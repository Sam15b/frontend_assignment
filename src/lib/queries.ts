"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type {
  Channel,
  FireResult,
  LogEntry,
  LogFilters,
  LogSummary,
  Matrix,
  Paginated,
  PreviewResult,
  Template,
  TemplateInput,
  TestSendResult,
  Trigger,
  TriggerInput,
  Variables,
  WhatsAppMode,
} from "./types";

export const keys = {
  matrix: ["matrix"] as const,
  variables: ["variables"] as const,
  logs: (filters: LogFilters) => ["logs", filters] as const,
  logSummary: ["logs", "summary"] as const,
  me: ["me"] as const,
};

function qs(params: object): string {
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") search.set(k, String(v));
  }
  const s = search.toString();
  return s ? `?${s}` : "";
}

// ----------------------------------------------------------------------------- queries

const fetchMatrix = () => api<Matrix>("/admin/notification-matrix/");
const selectWhatsAppMode = (matrix: Matrix) => matrix.whatsapp_mode;

export function useMatrix() {
  return useQuery({
    queryKey: keys.matrix,
    queryFn: fetchMatrix,
    // While a WhatsApp template waits for Meta, poll so APPROVED shows up by itself (template mode only).
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data || data.whatsapp_mode !== "template") return false;
      const pending = data.rows.some((r) => r.cells.whatsapp?.wa_status === "PENDING");
      return pending ? 30_000 : false;
    },
  });
}

/**
 * How the backend sends WhatsApp (from the matrix response). Reuses the cached matrix
 * without refetching it; defaults to "text", the backend default.
 */
export function useWhatsAppMode(): WhatsAppMode {
  // Stable queryFn/select: inline functions would count as new options on every render.
  const { data } = useQuery({ queryKey: keys.matrix, queryFn: fetchMatrix, staleTime: Infinity, select: selectWhatsAppMode });
  return data ?? "text";
}

export function useVariables() {
  return useQuery({
    queryKey: keys.variables,
    queryFn: () => api<Variables>("/admin/variables/"),
    staleTime: 5 * 60_000,
  });
}

export function useLogs(filters: LogFilters) {
  return useQuery({
    queryKey: keys.logs(filters),
    queryFn: () => api<Paginated<LogEntry>>(`/admin/logs/${qs(filters)}`),
    placeholderData: (previous) => previous,
    refetchInterval: (query) =>
      query.state.data?.results.some((log) => log.status === "queued") ? 5_000 : false,
  });
}

export function useLogSummary() {
  return useQuery({
    queryKey: keys.logSummary,
    queryFn: () => api<LogSummary>("/admin/logs/summary/"),
    refetchInterval: 30_000,
  });
}

// ----------------------------------------------------------------------------- mutations

function useInvalidatingMutation<TVars, TResult>(fn: (vars: TVars) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.matrix }),
  });
}

export function useCreateTemplate() {
  return useInvalidatingMutation(
    (data: TemplateInput & { trigger: number; channel: Channel }) =>
      api<Template>("/admin/templates/", { method: "POST", json: data }),
  );
}

export function useUpdateTemplate() {
  return useInvalidatingMutation(({ id, ...data }: TemplateInput & { id: number }) =>
    api<Template>(`/admin/templates/${id}/`, { method: "PATCH", json: data }),
  );
}

export function useDeleteTemplate() {
  return useInvalidatingMutation((id: number) =>
    api<void>(`/admin/templates/${id}/`, { method: "DELETE" }),
  );
}

/** Optimistic: the switch flips at once and snaps back if the request fails. */
export function useToggleTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, is_enabled }: { id: number; is_enabled: boolean }) =>
      api<Template>(`/admin/templates/${id}/toggle/`, { method: "POST", json: { is_enabled } }),
    onMutate: async ({ id, is_enabled }) => {
      await queryClient.cancelQueries({ queryKey: keys.matrix });
      const previous = queryClient.getQueryData<Matrix>(keys.matrix);
      if (previous) {
        queryClient.setQueryData<Matrix>(keys.matrix, setTemplate(previous, id, { is_enabled }));
      }
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(keys.matrix, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.matrix }),
  });
}

export function setTemplate(matrix: Matrix, id: number, patch: Partial<Template>): Matrix {
  return {
    ...matrix,
    rows: matrix.rows.map((row) => ({
      ...row,
      cells: Object.fromEntries(
        Object.entries(row.cells).map(([channel, tpl]) => [
          channel,
          tpl && tpl.id === id ? { ...tpl, ...patch } : tpl,
        ]),
      ) as typeof row.cells,
    })),
  };
}

export function usePreviewTemplate() {
  return useMutation({
    mutationFn: ({ id, context }: { id: number; context?: Record<string, string> }) =>
      api<PreviewResult>(`/admin/templates/${id}/preview/`, {
        method: "POST",
        json: { context: context ?? {} },
      }),
  });
}

export function useTestSend() {
  return useInvalidatingMutation(
    ({ id, ...body }: { id: number; to?: string; context?: Record<string, string> }) =>
      api<TestSendResult>(`/admin/templates/${id}/test/`, { method: "POST", json: body }),
  );
}

export function useSubmitWhatsApp() {
  return useInvalidatingMutation((id: number) =>
    api<Template>(`/admin/templates/${id}/whatsapp/submit/`, { method: "POST" }),
  );
}

export function useSyncWhatsApp() {
  return useInvalidatingMutation((id: number) =>
    api<Template>(`/admin/templates/${id}/whatsapp/sync/`, { method: "POST" }),
  );
}

export function useCreateTrigger() {
  return useInvalidatingMutation((data: TriggerInput) =>
    api<Trigger>("/admin/triggers/", { method: "POST", json: data }),
  );
}

export function useUpdateTrigger() {
  return useInvalidatingMutation(({ id, ...data }: Partial<TriggerInput> & { id: number }) =>
    api<Trigger>(`/admin/triggers/${id}/`, { method: "PATCH", json: data }),
  );
}

export function useDeleteTrigger() {
  return useInvalidatingMutation((id: number) =>
    api<void>(`/admin/triggers/${id}/`, { method: "DELETE" }),
  );
}

export function useFireTrigger() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, user_id }: { id: number; user_id?: number }) =>
      api<FireResult>(`/admin/triggers/${id}/fire/`, {
        method: "POST",
        json: user_id ? { user_id } : {},
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["logs"] }),
  });
}
