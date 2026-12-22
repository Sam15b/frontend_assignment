import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MatrixCell } from "@/components/admin/matrix/MatrixCell";
import { MatrixView, matrixSummary } from "@/components/admin/matrix/NotificationMatrix";
import { queryWrapper } from "@/test/dom";
import { makeMatrix, makeTemplate, makeTrigger } from "@/test/fixtures";

function actions() {
  return {
    onCreate: vi.fn(),
    onEdit: vi.fn(),
    onTest: vi.fn(),
    onEditTrigger: vi.fn(),
    onToggleTrigger: vi.fn(),
    onFireTrigger: vi.fn(),
    onDeleteTrigger: vi.fn(),
  };
}

describe("MatrixCell", () => {
  it("empty cell offers Create", async () => {
    const a = actions();
    render(<MatrixCell trigger={makeTrigger()} channel="webpush" template={null} actions={a} />, { wrapper: queryWrapper() });
    await userEvent.click(screen.getByRole("button", { name: "Create Web Push template for Login" }));
    expect(a.onCreate).toHaveBeenCalledWith(expect.objectContaining({ key: "login" }), "webpush");
  });

  it("filled cell shows text, state and Edit/Test", async () => {
    const a = actions();
    render(<MatrixCell trigger={makeTrigger()} channel="email" template={makeTemplate()} actions={a} />, { wrapper: queryWrapper() });
    expect(screen.getByText("You logged in")).toBeInTheDocument();
    expect(screen.getByText("{{first_name}}")).toHaveClass("var-chip");
    expect(screen.getByRole("switch", { name: "Turn Login Email on/off" })).toBeChecked();
    await userEvent.click(screen.getByRole("button", { name: "Test send Email for Login" }));
    expect(a.onTest).toHaveBeenCalled();
  });

  it("explains a WhatsApp template that is not approved", () => {
    const template = makeTemplate({ channel: "whatsapp", subject: null, wa_status: "PENDING", is_ready: false });
    render(<MatrixCell trigger={makeTrigger()} channel="whatsapp" template={template} actions={actions()} />, {
      wrapper: queryWrapper({ whatsappMode: "template" }),
    });
    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.getByText("won't send until approved")).toBeInTheDocument();
  });

  it("shows no approval status for a WhatsApp template in text mode", () => {
    const template = makeTemplate({ channel: "whatsapp", subject: null, wa_status: "DRAFT", is_ready: true, is_enabled: true });
    render(<MatrixCell trigger={makeTrigger()} channel="whatsapp" template={template} actions={actions()} />, { wrapper: queryWrapper() });
    expect(screen.queryByText("Draft")).not.toBeInTheDocument();
    expect(screen.queryByText("won't send until approved")).not.toBeInTheDocument();
    expect(screen.queryByText("Not approved yet")).not.toBeInTheDocument();
  });

  it("flags an incomplete WhatsApp template in text mode as Incomplete", () => {
    const template = makeTemplate({ channel: "whatsapp", subject: null, body: "", wa_status: "DRAFT", is_ready: false });
    render(<MatrixCell trigger={makeTrigger()} channel="whatsapp" template={template} actions={actions()} />, { wrapper: queryWrapper() });
    expect(screen.getByText("Incomplete")).toBeInTheDocument();
  });

  it("flags an incomplete email template", () => {
    const template = makeTemplate({ is_ready: false });
    render(<MatrixCell trigger={makeTrigger()} channel="email" template={template} actions={actions()} />, { wrapper: queryWrapper() });
    expect(screen.getByText("Incomplete")).toBeInTheDocument();
  });
});

describe("MatrixView", () => {
  it("renders one row per trigger and a summary", () => {
    const matrix = makeMatrix();
    expect(matrixSummary(matrix)).toEqual({ triggers: 2, total: 6, configured: 2, enabled: 2 });
    render(<MatrixView matrix={matrix} actions={actions()} />, { wrapper: queryWrapper() });
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(3); // header + 2
    expect(within(table).getByText("inactivity · 7 days")).toBeInTheDocument();
    expect(within(table).getByText("inactive")).toBeInTheDocument();
    expect(within(table).getAllByText("Create template")).toHaveLength(4);
    expect(screen.getByText("2 triggers · 2/6 cells configured · 2 enabled")).toBeInTheDocument();
  });

  it("hides Delete for system triggers", async () => {
    render(<MatrixView matrix={makeMatrix()} actions={actions()} />, { wrapper: queryWrapper() });
    const table = screen.getByRole("table");
    await userEvent.click(within(table).getByRole("button", { name: "Actions for Login" }));
    expect(screen.getByRole("menuitem", { name: "Edit" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Delete" })).not.toBeInTheDocument();
  });
});
