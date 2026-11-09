import { render, screen } from "@testing-library/react";
import SearchBar from "@/app/components/SearchBar";

jest.mock("next/form", () => ({
  __esModule: true,
  default: (props) => <form {...props} />,
}));

test("input is empty and Clear is hidden when not searching", () => {
  render(<SearchBar />);
  expect(screen.getByRole("searchbox", { name: /search listings/i })).toHaveValue("");
  expect(screen.queryByRole("link", { name: /clear/i })).not.toBeInTheDocument();
});

test("shows the current search and a Clear link back to /listings", () => {
  render(<SearchBar search="bike" />);
  expect(screen.getByRole("searchbox")).toHaveValue("bike");
  expect(screen.getByRole("link", { name: /clear/i })).toHaveAttribute("href", "/listings");
});

test("submits as a GET to /listings with the keyword in the 'search' field", () => {
  render(<SearchBar search="bike" />);
  const form = screen.getByRole("searchbox").closest("form");
  expect(form).toHaveAttribute("action", "/listings");
  expect(screen.getByRole("searchbox")).toHaveAttribute("name", "search");
});