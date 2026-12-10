import PronunciationButton from "../../../components/PronunciationButton";
import { kana, type Kana, type Script } from "../data/kana";

const columns = ["a", "i", "u", "e", "o"];
const rows = Array.from({ length: 15 }, (_, index) =>
  kana.filter(({ row, reading }) => row === index && reading !== "n"),
);
const nasal = kana.find(({ reading }) => reading === "n");

export default function KanaChart({
  script,
  onPlay,
}: {
  script: Script;
  onPlay: () => void;
}) {
  function glyphButton(entry: Kana) {
    return (
      <PronunciationButton
        className="kana"
        text={entry[script]}
        onPlay={onPlay}
      >
        <span lang="ja">{entry[script]}</span>
        <small>{entry.reading}</small>
      </PronunciationButton>
    );
  }

  function group(title: string, entries: Kana[][], showNasal = false) {
    return (
      <table className="kana-chart" key={title}>
        <caption>{title}</caption>
        <thead>
          <tr>
            <td />
            {columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {entries.map((row) => (
            <tr key={row[0].row}>
              <th scope="row" lang="ja">
                {row[0][script]}行
              </th>
              {columns.map((column) => {
                const entry = row.find(({ reading }) =>
                  reading.endsWith(column),
                );
                return <td key={column}>{entry && glyphButton(entry)}</td>;
              })}
            </tr>
          ))}
        </tbody>
        {showNasal && nasal && (
          <tfoot>
            <tr>
              <th scope="row">拨音</th>
              <td>{glyphButton(nasal)}</td>
              <td colSpan={4} />
            </tr>
          </tfoot>
        )}
      </table>
    );
  }

  return (
    <div className="kana-chart-groups">
      {group("清音", rows.slice(0, 10), true)}
      {group("浊音", rows.slice(10, 14))}
      {group("半浊音", rows.slice(14))}
    </div>
  );
}
