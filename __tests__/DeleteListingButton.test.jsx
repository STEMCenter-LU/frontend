import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DeleteListingButton from "@/app/components/DeleteListingButton";

const push = jest.fn();
const refresh = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  global.fetch = jest.fn();
  window.alert = jest.fn();
});

test("does nothing if the user cancels the confirm dialog", async () => {
  window.confirm = jest.fn(() => false);
  render(<DeleteListingButton id="abc" />);

  await userEvent.click(screen.getByRole("button", { name: /delete/i }));

  expect(fetch).not.toHaveBeenCalled();
  expect(push).not.toHaveBeenCalled();
});

test("DELETEs, then goes to /my-listings and refreshes", async () => {
  window.confirm = jest.fn(() => true);
  fetch.mockResolvedValue({ ok: true });
  render(<DeleteListingButton id="abc" />);

  await userEvent.click(screen.getByRole("button", { name: /delete/i }));

  expect(fetch).toHaveBeenCalledWith("/api/listings/abc", { method: "DELETE" });
  expect(push).toHaveBeenCalledWith("/my-listings");
  expect(refresh).toHaveBeenCalled();
});

test("alerts and does not navigate when the delete fails", async () => {
  window.confirm = jest.fn(() => true);
  fetch.mockResolvedValue({ ok: false });
  render(<DeleteListingButton id="abc" />);

  await userEvent.click(screen.getByRole("button", { name: /delete/i }));

  expect(window.alert).toHaveBeenCalledWith("Failed to delete listing");
  expect(push).not.toHaveBeenCalled();
});