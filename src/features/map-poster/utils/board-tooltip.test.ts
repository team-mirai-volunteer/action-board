import { createBoardTooltipElement } from "./board-tooltip";

describe("createBoardTooltipElement", () => {
  test("番号・名前・住所・市区町村を改行区切りで表示する", () => {
    const el = createBoardTooltipElement({
      number: "1-2",
      name: "公園前",
      address: "テスト町1-1-1",
      city: "テスト市",
    });

    expect(el.tagName).toBe("DIV");
    expect(el.querySelectorAll("br")).toHaveLength(2);
    const texts = Array.from(el.childNodes)
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent);
    expect(texts).toEqual(["#1-2 公園前", "テスト町1-1-1", "テスト市"]);
  });

  test("番号がない場合は # を表示しない", () => {
    const el = createBoardTooltipElement({
      number: null,
      name: "公園前",
      address: "テスト町1-1-1",
      city: "テスト市",
    });

    expect(el.childNodes[0].textContent).toBe("公園前");
  });

  test("null の値は空文字として扱う", () => {
    const el = createBoardTooltipElement({
      number: null,
      name: null,
      address: null,
      city: null,
    });

    expect(el.textContent).toBe("");
    expect(el.querySelectorAll("br")).toHaveLength(2);
  });

  test("HTML文字はパースされずテキストノードとして描画される", () => {
    const el = createBoardTooltipElement({
      number: "<b>1</b>",
      name: '<img src="x" alt="name">',
      address: "<script>void 0</script>",
      city: "<a href='/x'>city & town</a>",
    });

    // br 以外の要素は生成されない
    expect(el.querySelectorAll("*")).toHaveLength(2);
    expect(el.querySelectorAll(":not(br)")).toHaveLength(0);
    expect(el.querySelector("img")).toBeNull();
    expect(el.querySelector("script")).toBeNull();
    expect(el.querySelector("a")).toBeNull();

    // 入力はそのまま文字列として保持される
    const texts = Array.from(el.childNodes)
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent);
    expect(texts).toEqual([
      '#<b>1</b> <img src="x" alt="name">',
      "<script>void 0</script>",
      "<a href='/x'>city & town</a>",
    ]);

    // シリアライズ時はエスケープされる
    expect(el.innerHTML).toContain("&lt;script&gt;");
    expect(el.innerHTML).not.toContain("<script>");
  });
});
