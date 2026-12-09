import { useRef, useState } from "react";
import { Play, X } from "lucide-react";
import { Button } from "./ui/button";
import clip from "../assets/movement-simulation.mp4.asset.json";
import poster from "../assets/movement-simulation-poster.jpg.asset.json";

export function MovementPreview() {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [opened, setOpened] = useState(false);
  return (
    <>
      <Button ref={trigger} variant="journalOutline" aria-haspopup="dialog" onClick={() => {
        dialog.current?.showModal();
        setOpened(true);
      }}><Play aria-hidden="true" /> View movement simulation</Button>
      <dialog ref={dialog} className="movement-preview" aria-labelledby="movement-preview-title" aria-describedby="movement-preview-description" onClose={() => {
        setOpened(false);
        trigger.current?.focus();
      }}>
        <div className="movement-preview-heading">
          <h2 id="movement-preview-title">Movement simulation preview</h2>
          <Button variant="journalOutline" size="icon" aria-label="Close movement preview" onClick={() => dialog.current?.close()}><X aria-hidden="true" /></Button>
        </div>
        <p id="movement-preview-description">Concept illustration only. This is not live body analysis, a rep estimate or technique guidance. No camera is used.</p>
        {opened && <video src={clip.url} poster={poster.url} width={1280} height={720} controls loop muted playsInline preload="metadata" autoPlay={!window.matchMedia("(prefers-reduced-motion: reduce)").matches} aria-label="Animated mannequin bench presses, back squats, then deadlifts, with illustrative joint markers. No sound." />}
        <p className="movement-preview-status">15-second silent animation of a rendered mannequin. The teal joint markers are illustrative and drawn into the animation, not produced by the app.</p>
      </dialog>
    </>
  );
}