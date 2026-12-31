import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Maximize2, MessageCircle, Mic, MicOff, Minimize2, PhoneOff, Video, VideoOff, Volume2, VolumeX } from "lucide-react";
import { useNavigate } from "react-router";
import { Thing } from "@/components/dash/object";
import map from "@/components/home/city.json";
import { changeCall, clock, endCall, tell, useCall, type Call } from "@/lib/call";
import { PROS } from "@/lib/campus";
import { useDesk } from "@/lib/desk";
import { cn, initials } from "@/lib/format";
import { HALLS, JOB_SPOTS, route, spotOf } from "@/lib/places";

/** Whatever call is going on, on top of any page. */
export function Calls() {
  const call = useCall();
  if (!call) return null;
  return call.small ? <Pill call={call} /> : <Screen call={call} />;
}

function useSeconds(since: number | null) {
  const [now, setNow] = useState(since ?? 0);
  useEffect(() => {
    if (!since) return;
    const tick = () => setNow(Date.now());
    tick();
    const t = setInterval(tick, 500);
    return () => clearInterval(t);
  }, [since]);
  return since ? Math.max(0, Math.round((now - since) / 1000)) : 0;
}
const Time = ({ call }: { call: Call }) => {
  const s = useSeconds(call.since);
  return call.since ? <span className="tabular-nums">{clock(s)}</span> : <>Ringing</>;
};

/** The call while you read the chat or look at the map. */
const Pill = ({ call }: { call: Call }) => (
  <div className="call-pill">
    <button type="button" onClick={() => changeCall({ small: false })} aria-label={`Back to the call with ${call.person}`}>
      <span aria-hidden className="call-face">{initials(call.person)}</span>
      <span className="min-w-0 text-left">
        <span className="block truncate font-medium">{call.person.split(" ")[0]}</span>
        <span className="block text-[13px] text-white/75">
          <Time call={call} />
        </span>
      </span>
      <Maximize2 aria-hidden className="size-4" />
    </button>
    <button type="button" onClick={endCall} aria-label="End the call" className="call-end">
      <PhoneOff aria-hidden />
    </button>
  </div>
);

function Screen({ call }: { call: Call }) {
  const box = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const [sent, setSent] = useState(false);
  const name = call.person.split(" ")[0]!;
  const { me } = useDesk();
  const pro = call.side === "job" ? PROS.find((p) => p.name === call.person) : undefined;
  const there = (pro && spotOf(pro)) ?? JOB_SPOTS[call.id];
  const here = (HALLS.find((h) => h.name === me.hall) ?? HALLS[0]!).at;
  const way = useMemo(() => (there ? route(here, there) : undefined), [here, there]);
  useEffect(() => {
    const el = box.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent(false), 2200);
    return () => clearTimeout(t);
  }, [sent]);
  const shrink = () => changeCall({ small: true });

  return (
    <dialog
      ref={box}
      aria-label={`${call.video ? "Video" : "Voice"} call with ${call.person}`}
      className="call"
      onCancel={(e) => {
        // Escape shrinks the call. It never hangs up on anyone.
        e.preventDefault();
        shrink();
      }}
    >
      {call.video ? <Bench call={call} /> : <Way way={way?.line} name={name} />}
      <button type="button" onClick={shrink} aria-label="Make the call small" className="call-shrink">
        <Minimize2 aria-hidden className="size-5" />
      </button>
      {call.video && <Self />}

      <section className="call-sheet">
        <div className="call-who">
          <span aria-hidden className={cn("call-face", !call.since && "ringing")}>{initials(call.person)}</span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-2xl leading-tight tracking-tight">{call.person}</h2>
            <p className="truncate text-[15px] text-muted">
              {call.about}
              {pro && `, rated ${pro.rating}`}
            </p>
          </div>
          <p role="status" className="call-time">
            {call.since ? <Time call={call} /> : "Ringing"}
          </p>
        </div>
        {!call.video && way && (
          <dl className="call-way">
            <div>
              <dt>{name} is</dt>
              <dd>{way.minutes} min walk away</dd>
            </div>
            <div>
              <dt>{way.by.length ? "Along" : "Distance"}</dt>
              <dd className="truncate">{way.by[0] ?? `${way.metres} m`}</dd>
            </div>
          </dl>
        )}
        <div className="call-keys">
          <Key on={call.muted} label={call.muted ? "Unmute" : "Mute"} icon={call.muted ? MicOff : Mic} onClick={() => changeCall({ muted: !call.muted })} />
          {call.video ? (
            <Key
              label={sent ? "Sent" : "Photo"}
              icon={Camera}
              off={!call.since}
              onClick={() => {
                tell(call, { from: "you", at: "Now", kind: call.fixed ? "photo-after" : "photo-before" });
                setSent(true);
              }}
            />
          ) : (
            <Key on={call.speaker} label="Speaker" icon={call.speaker ? Volume2 : VolumeX} onClick={() => changeCall({ speaker: !call.speaker })} />
          )}
          <Key on={call.video} label="Video" icon={call.video ? Video : VideoOff} onClick={() => changeCall({ video: !call.video })} />
          <Key
            label="Chat"
            icon={MessageCircle}
            onClick={() => {
              shrink();
              void navigate(`/dashboard/messages?with=${call.id}`);
            }}
          />
          <Key label="End" icon={PhoneOff} onClick={endCall} end />
        </div>
        <p className="mt-3 text-center text-[13px] text-muted">Preview. Nobody is really called yet.</p>
      </section>
    </dialog>
  );
}

const Key = ({ label, icon: Icon, onClick, on, off, end }: { label: string; icon: typeof Mic; onClick: () => void; on?: boolean; off?: boolean; end?: boolean }) => (
  <button type="button" onClick={onClick} disabled={off} aria-pressed={on} className={cn("call-key", end && "call-end")}>
    <span>
      <Icon aria-hidden />
    </span>
    {label}
  </button>
);

/** On a voice call: the walk between the two of you. */
function Way({ way, name }: { way?: number[][]; name: string }) {
  const [a, b] = [way?.[0] ?? [50, 50], way?.at(-1) ?? [50, 50]];
  const d = way && `M${way.map(([x, y]) => `${((x! / 100) * map.width).toFixed(0)} ${((y! / 100) * map.height).toFixed(0)}`).join("L")}`;
  // Zoomed so both ends fit above the sheet.
  const far = Math.max(8, Math.abs(a[0]! - b[0]!), Math.abs(a[1]! - b[1]!));
  return (
    <div aria-hidden className="call-map" style={{ "--x": (a[0]! + b[0]!) / 200, "--y": (a[1]! + b[1]!) / 200, "--far": far / 100 } as React.CSSProperties}>
      <div>
        <img alt="" src="/city/campus.avif" />
        {d && (
          <svg viewBox={`0 0 ${map.width} ${map.height}`}>
            <path d={d} />
            <path d={d} pathLength={100} className="go" />
          </svg>
        )}
        <i style={{ left: `${a[0]}%`, top: `${a[1]}%` }}>
          <b>You</b>
        </i>
        {way && (
          <i className="them" style={{ left: `${b[0]}%`, top: `${b[1]}%` }}>
            <b>{name}</b>
          </i>
        )}
      </div>
    </div>
  );
}

/** On a video call: their camera, pointed at the thing on the bench. */
const Bench = ({ call }: { call: Call }) => (
  <div className={cn("call-bench", !call.since && "waiting")}>
    <div>
      <Thing trade={call.trade} fixed={call.fixed} />
    </div>
    <p>{call.since ? call.about : `Waiting for ${call.person.split(" ")[0]}’s camera`}</p>
  </div>
);

/** Your own camera, if you allow it. The picture never leaves this page. */
function Self() {
  const view = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"asking" | "on" | "off">("asking");
  useEffect(() => {
    let gone = false;
    let stream: MediaStream | undefined;
    const ask = navigator.mediaDevices?.getUserMedia({ video: { facingMode: "user" } }) ?? Promise.reject(new Error("No camera"));
    ask.then(
      (s) => {
        stream = s;
        if (gone) return s.getTracks().forEach((t) => t.stop());
        view.current!.srcObject = s;
        setState("on");
      },
      () => !gone && setState("off"),
    );
    return () => {
      gone = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  return (
    <div className="call-self">
      <video ref={view} autoPlay muted playsInline aria-label="Your camera" hidden={state !== "on"} />
      {state !== "on" && <p>{state === "asking" ? "Allow your camera to show here" : "Your camera is off"}</p>}
    </div>
  );
}
