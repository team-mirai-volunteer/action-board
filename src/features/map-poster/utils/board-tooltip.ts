type BoardTooltipSource = {
  number: string | null;
  name: string | null;
  address: string | null;
  city: string | null;
};

/**
 * 掲示板マーカー用ツールチップのDOM要素を生成する。
 * 値はすべてテキストノードとして挿入し、HTMLとして解釈させない。
 */
export function createBoardTooltipElement(
  board: BoardTooltipSource,
): HTMLElement {
  const container = document.createElement("div");
  const lines = [
    `${board.number ? `#${board.number} ` : ""}${board.name ?? ""}`,
    board.address ?? "",
    board.city ?? "",
  ];

  lines.forEach((line, index) => {
    if (index > 0) {
      container.appendChild(document.createElement("br"));
    }
    container.appendChild(document.createTextNode(line));
  });

  return container;
}
