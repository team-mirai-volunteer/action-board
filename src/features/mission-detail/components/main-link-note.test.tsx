import { act, fireEvent, render, screen } from "@testing-library/react";
import { MainLinkNote } from "./main-link-note";

jest.mock("lucide-react", () => ({
  Check: () => <div data-testid="check-icon" />,
  Copy: () => <div data-testid="copy-icon" />,
}));

describe("MainLinkNote", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    Object.assign(navigator, {
      clipboard: { writeText: jest.fn().mockResolvedValue(undefined) },
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("note_value が無いときは何も表示しない", () => {
    const { container } = render(
      <MainLinkNote
        mainLink={{ note_label: "視聴パスワード", note_value: null }}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("見出しと値を表示し、コピーボタンで値だけをクリップボードにコピーする", async () => {
    render(
      <MainLinkNote
        mainLink={{ note_label: "視聴パスワード", note_value: "Txe7$nq#" }}
      />,
    );

    expect(screen.getByText("視聴パスワード:")).toBeInTheDocument();
    expect(screen.getByText("Txe7$nq#")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "視聴パスワードをコピー" }),
      );
    });

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("Txe7$nq#");
    expect(screen.getByText("コピーしました")).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(screen.getByText("コピー")).toBeInTheDocument();
  });
});
