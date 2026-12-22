import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, push: vi.fn() }), usePathname: () => "/" }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), loading: vi.fn(), dismiss: vi.fn() } }));

const login = vi.fn();
const logout = vi.fn();
vi.mock("@/lib/auth", () => ({ useAuth: () => ({ login, logout, status: "guest", user: null }) }));

import { LoginForm } from "@/app/(public)/login/LoginForm";
import { LogoutButton } from "@/components/site/LogoutButton";
import { ApiError } from "@/lib/api";

beforeEach(() => {
  login.mockReset();
  logout.mockReset();
  replace.mockReset();
});

describe("LoginForm", () => {
  it("submits the credentials and redirects by role", async () => {
    login.mockResolvedValue({ is_staff: true });
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText("Email"), "admin@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "secret-pass");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    await waitFor(() => expect(login).toHaveBeenCalledWith("admin@example.com", "secret-pass"));
    expect(replace).toHaveBeenCalledWith("/admin/notifications");
  });

  it("shows validation errors without calling the API", async () => {
    render(<LoginForm />);
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it("maps backend field errors under the input", async () => {
    login.mockRejectedValue(new ApiError(400, { detail: "Validation failed.", errors: { email: ["No such user."] } }));
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText("Email"), "x@example.com");
    await userEvent.type(screen.getByLabelText("Password"), "pw");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByText("No such user.")).toBeInTheDocument();
  });
});

describe("LogoutButton", () => {
  it("is disabled while the logout request runs", async () => {
    let finish!: () => void;
    logout.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    render(<LogoutButton />);
    const button = screen.getByRole("button", { name: "Log out" });
    await userEvent.click(button);
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(logout).toHaveBeenCalledTimes(1);
    finish();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
  });
});
