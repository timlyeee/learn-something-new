import { SpeakerHigh } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import {
  playPronunciation,
  pronunciationSources,
  type PronunciationSources,
} from "../lib/speech";
import { pressFeedback } from "../lib/pressFeedback";

interface Props {
  text: string | readonly string[];
  className?: string;
  label?: string;
  replayLabel?: string;
  children?: ReactNode;
  onPlay?: () => void;
  ref?: Ref<HTMLButtonElement>;
}

export default function PronunciationButton({ text, ...props }: Props) {
  const sources = pronunciationSources(text);
  if (!sources) return null;
  return <AudioButton key={sources.join("|")} sources={sources} {...props} />;
}

function AudioButton({
  sources,
  className = "sound-button",
  label = "听一听",
  replayLabel,
  children,
  onPlay,
  ref,
}: Omit<Props, "text"> & { sources: PronunciationSources }) {
  const stop = useRef<() => void>(undefined);
  const [played, setPlayed] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => () => stop.current?.(), []);

  return (
    <button
      {...pressFeedback}
      ref={ref}
      type="button"
      className={className}
      onClick={() => {
        setFailed(false);
        stop.current = playPronunciation(sources, {
          onStart: () => setPlayed(true),
          onError: () => setFailed(true),
        });
        onPlay?.();
      }}
    >
      {children ?? (
        <>
          <SpeakerHigh size={16} weight="regular" aria-hidden="true" />
          {!failed && (played && replayLabel ? replayLabel : label)}
        </>
      )}
      {failed && <small role="alert">播放失败，点此重试</small>}
    </button>
  );
}
