"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { WalletReadyState } from "@solana/wallet-adapter-base";
import { Icon } from "@/components/Icon";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { TrackRecordShare } from "@/components/TrackRecordShare";
import { TrackRecordUnverified } from "@/components/TrackRecordUnverified";
import { signedRead } from "@/lib/privateAccess";
import { fetchProfile, type Profile, type ProfileResult } from "@/lib/profileClient";
import { useEmbeddedWallet } from "@/lib/embeddedWallet";
import { ProfileRecord, RecordSummary } from "./ProfileRecord";
import { ProfileCardEditor, ProfileCardHeader } from "./ProfileCardView";
import type { ProfileCard } from "@/lib/profileCard";
import { PreviewNotice } from "@/components/PreviewNotice";
import { PREVIEW_CARD, PREVIEW_PROFILE, SAMPLE_PROFILE_ROUTE } from "@/lib/preview";

// "/profile/me" (and the older "/profile/demo" links) mean "whoever is connected".
const SELF_ALIASES = new Set(["me", "demo"]);

export default function ProfileView({ walletParam }: { walletParam: string }) {
  const { publicKey, wallet, connecting, signMessage } = useWallet();
  const { setVisible } = useWalletModal();
  // "Me" is a connected Phantom wallet, or the wallet that came with an email / Google sign-in.
  const embedded = useEmbeddedWallet();
  const connectedWallet = publicKey?.toBase58() ?? embedded.address ?? null;
  // Phantom reconnects on its own after a page load (autoConnect), but not instantly. If a wallet
  // was used before and is available, give it a moment instead of flashing "Connect your wallet".
  // The 2 s cap means a reconnect that never happens can't leave the page stuck on "One moment…".
  const [reconnectGrace, setReconnectGrace] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setReconnectGrace(false), 2000);
    return () => clearTimeout(t);
  }, []);
  const walletAvailable = wallet?.readyState === WalletReadyState.Installed || wallet?.readyState === WalletReadyState.Loadable;
  const phantomPending = !publicKey && (connecting || (reconnectGrace && walletAvailable));
  // Still finding out whether the visitor is signed in, or their wallet is being created.
  const signInPending = phantomPending || (embedded.enabled && !publicKey && (!embedded.ready || (embedded.authenticated && !embedded.address)));
  const isSelfRoute = SELF_ALIASES.has(walletParam);
  // "/profile/sample": a made-up track record anyone can look at (also shown on /profile/me
  // before the visitor signs in). Nothing is fetched for it.
  const isSampleRoute = walletParam === SAMPLE_PROFILE_ROUTE;
  const target = isSampleRoute ? null : isSelfRoute ? connectedWallet : walletParam;

  const [loaded, setLoaded] = useState<{ wallet: string; result: ProfileResult } | null>(null);
  const result = loaded?.wallet === target ? loaded?.result : undefined;

  useEffect(() => {
    if (!target) return;
    let cancelled = false;
    fetchProfile(target).then((result) => {
      if (!cancelled) setLoaded({ wallet: target, result });
    });
    return () => { cancelled = true; };
  }, [target]);

  const shell = (body: ReactNode, extra = "") => <><SiteHeader view="profile" /><main className={`shell${extra}`}>{body}</main><SiteFooter /></>;
  // Sign-in, loading and error screens use the same card as the claim page.
  const message = (symbol: string, title: string, text: string, action?: ReactNode) => shell(<div className="center-page"><div className="claim-panel"><div className="large-symbol"><Icon name={symbol} size={32}/></div><h1>{title}</h1><p>{text}</p>{action}</div></div>, " claim-v2");

  // The sample track record, with the way to see your own on top.
  const signInButtons = embedded.enabled
    ? <><button className="button primary" onClick={() => embedded.login()}>Sign in <Icon name="arrow" size={15}/></button><button className="button secondary" onClick={() => setVisible(true)}>Connect Phantom</button></>
    : <button className="button primary" onClick={() => setVisible(true)}>Connect wallet <Icon name="wallet" size={15}/></button>;
  const samplePage = (asking: boolean) => shell(<>
    <PreviewNotice title="This is a sample track record" text={asking
      ? <>So you can see what one looks like. {embedded.enabled ? "Sign in" : "Connect your wallet"} to see the events you’ve shown up to, your private check-ins and your receipts. Or <Link href="/verify">look up any wallet</Link>.</>
      : <>Made-up badges, so you can see what a track record looks like. <Link href="/profile/me">See your own</Link> or <Link href="/verify">look up any wallet</Link>.</>}>
      {asking && signInButtons}
    </PreviewNotice>
    <RecordContent profile={PREVIEW_PROFILE} isMine={false} sample />
  </>, " rec-page");

  if (isSampleRoute) return samplePage(false);
  if (isSelfRoute && !connectedWallet && signInPending) {
    return message("spark", "One moment…", "Checking whether you’re signed in.");
  }
  if (isSelfRoute && !connectedWallet) return samplePage(true);
  if (connectedWallet && target === connectedWallet) {
    return shell(<OwnerRecord key={target} wallet={target} publicResult={result} sign={publicKey ? signMessage : embedded.signMessage} />, " rec-page");
  }
  if (!result) {
    return message("spark", "Gathering the track record…", "Reading badges from Solana devnet.");
  }
  if (!result.ok && result.error === "invalid_wallet") {
    return message("shield", "That’s not a wallet address.", "Check the link, or look up a wallet on the Verify page.", <Link className="button primary full" style={{marginTop: 25}} href="/verify">Verify attendance <Icon name="arrow" size={16}/></Link>);
  }
  if (!result.ok) {
    return message("shield", "Couldn’t reach Solana devnet.", "Refresh in a moment to load this wallet’s public badges.");
  }
  return shell(<RecordContent profile={result.profile} isMine={false} />, " rec-page");
}

/**
 * The opt-in profile card (name, school, About, LinkedIn…) above the record, loaded for whichever
 * wallet is shown. Its owner can edit it; visitors see it only once it's switched on.
 */
function useProfileCard(wallet: string, skip = false) {
  const [card, setCard] = useState<{ wallet: string; card: ProfileCard | null } | null>(null);
  useEffect(() => {
    if (skip) return;
    let cancelled = false;
    fetch(`/api/profile-card/${encodeURIComponent(wallet)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { card: null }))
      .then((d: { card?: ProfileCard | null }) => { if (!cancelled) setCard({ wallet, card: d.card ?? null }); })
      .catch(() => { if (!cancelled) setCard({ wallet, card: null }); });
    return () => { cancelled = true; };
  }, [wallet, skip]);
  return [card?.wallet === wallet ? card.card : null, (c: ProfileCard) => setCard({ wallet, card: c })] as const;
}

function RecordContent({ profile, isMine, sample = false }: { profile: Profile; isMine: boolean; sample?: boolean }) {
  const [loadedCard, setCard] = useProfileCard(profile.wallet, sample);
  const card = sample ? PREVIEW_CARD : loadedCard;
  const [editing, setEditing] = useState(false);
  return <>
    <div className="pc-wrap"><ProfileCardHeader card={card} isMine={isMine} onEdit={() => setEditing(true)} summary={<RecordSummary profile={profile} />} /></div>
    <ProfileRecord profile={profile} isMine={isMine} />
    {editing && isMine && <ProfileCardEditor wallet={profile.wallet} initial={card} onClose={() => setEditing(false)} onSaved={(c) => { setCard(c); setEditing(false); }} />}
    <TrackRecordUnverified badges={profile.unverified} total={profile.unverifiedTotal}/>
    <TrackRecordShare wallet={sample ? SAMPLE_PROFILE_ROUTE : profile.wallet} isMine={isMine}/>
  </>;
}

function OwnerRecord({ wallet, publicResult, sign }: {
  wallet: string; publicResult?: ProfileResult; sign?: (bytes: Uint8Array) => Promise<Uint8Array>;
}) {
  const [unlocked, setUnlocked] = useState<Profile | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function unlock() {
    if (!sign || busy) return;
    setBusy(true); setError("");
    try {
      const res = await signedRead(`/api/profile/${wallet}`, "profile", wallet, sign);
      if (!res.ok) throw new Error();
      setUnlocked(await res.json());
    } catch {
      setError("Couldn’t open your private record. Approve the wallet signature and try again.");
    } finally { setBusy(false); }
  }
  const profile = unlocked ?? (publicResult?.ok ? publicResult.profile : null);
  return <>
    {(!unlocked || unlocked.partial) && <section className="panel rec-unlock-private">
      <button className="button primary" onClick={unlock} disabled={busy || !sign}>
        {busy ? "Opening private record…" : unlocked ? "Refresh private record" : "View my private check-ins and receipts"}
      </button>
      {!sign && <p>This wallet needs message signing to open your private record.</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
    </section>}
    {profile && <RecordContent profile={profile} isMine/>}
  </>;
}
