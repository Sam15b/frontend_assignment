import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
const auth = vi.hoisted(() => ({ value: { status: "loading", user: null as unknown } }));
vi.mock("@/lib/auth", () => ({ useAuth: () => auth.value }));

import { AdminGuard } from "@/components/admin/AdminGuard";

beforeEach(() => replace.mockReset());

describe("AdminGuard", () => {
  it("redirects guests to login with next", () => {
    auth.value = { status: "guest", user: null };
    window.history.pushState({}, "", "/admin/logs");
    render(<AdminGuard>secret</AdminGuard>);
    expect(replace).toHaveBeenCalledWith("/login?next=%2Fadmin%2Flogs");
    expect(screen.queryByText("secret")).not.toBeInTheDocument();
  });

  it("shows Admins only to normal users", () => {
    auth.value = { status: "authenticated", user: { is_staff: false } };
    render(<AdminGuard>secret</AdminGuard>);
    expect(screen.getByRole("heading", { name: "Admins only" })).toBeInTheDocument();
    expect(screen.queryByText("secret")).not.toBeInTheDocument();
  });

  it("renders children for staff", () => {
    auth.value = { status: "authenticated", user: { is_staff: true } };
    render(<AdminGuard>secret</AdminGuard>);
    expect(screen.getByText("secret")).toBeInTheDocument();
  });
});
