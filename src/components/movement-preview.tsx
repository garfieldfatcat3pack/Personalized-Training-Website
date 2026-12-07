import { useRef, useState } from "react";
import { Play, X } from "lucide-react";
import { Button } from "./ui/button";
import storyboard from "../assets/movement-storyboard.png.asset.json";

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
        {opened && <img src={storyboard.url} width={1536} height={1024} alt="Proposed animation sequence: a mannequin bench presses, back squats, then deadlifts, shown at two positions for each lift." />}
        <p className="movement-preview-status"><strong>Animation awaiting approval.</strong> The planned video will show a rendered mannequin with illustrative shoulder, elbow, hip and knee markers.</p>
      </dialog>
    </>
  );
}