import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LoanRequestButton } from "@/components/kop/LoanRequestButton";
import { MemberView } from "@/components/kop/MemberView";
import type { KopData, Member } from "@/lib/koperasi";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span> }));

const me: Member = { id: "me", code: 1, name: "Sujana", username: "sujana", user_id: "signed-in", rekening: "BCA 6485011441" };
const other: Member = { ...me, id: "other", name: "Harta", user_id: "other-user", rekening: "BCA 6485011459" };
const data: KopData = { members: [other, me], savings: [], loans: [], payments: [], deposits: [], history: [], distributions: [] };

function wrapper(userId: string | null = "signed-in") {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(["koperasi"], data);
  client.setQueryData(["role"], { userId, isAdmin: false, email: null });
  return ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("direct WhatsApp loan requests", () => {
  it.each(["beranda", "full"] as const)("%s sends the signed-in account's encoded template in one click", (mode) => {
    const writeText = vi.fn(() => { throw new Error("Clipboard must never be used"); });
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    // The viewed member deliberately differs from the logged-in account.
    render(<MemberView member={other} data={data} mode={mode} showPopup={false} />, { wrapper: wrapper() });
    const link = screen.getByRole("link", { name: "Ajukan Pinjaman" });
    let destination = "";
    link.addEventListener("click", (event) => {
      destination = link.getAttribute("href") ?? "";
      event.preventDefault(); // Stop jsdom from navigating outside the test.
    });
    fireEvent.click(link);
    expect(destination).toBe("https://wa.me/?text=" + encodeURIComponent("*Pinjaman*\nNama: Sujana\nTenor:\nNominal:\nRekening: BCA 6485011441"));
    expect(writeText).not.toHaveBeenCalled();
  });

  it("never falls back to another member when the account is unlinked", () => {
    render(<LoanRequestButton />, { wrapper: wrapper("unlinked") });
    const link = screen.getByText("Ajukan Pinjaman");
    expect(link.getAttribute("href")).toBeNull();
    expect(fireEvent.click(link)).toBe(false);
  });
});