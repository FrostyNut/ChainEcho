import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#a5b4fc";

const ABI = [
  { name: "post", type: "function", stateMutability: "nonpayable", inputs: [{ name: "content", type: "string" }, { name: "tag", type: "string" }], outputs: [{ type: "uint256" }] },
  { name: "like", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "echo", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getPost", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "author", type: "address" }, { name: "content", type: "string" }, { name: "tag", type: "string" }, { name: "likes", type: "uint256" }, { name: "echoes", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyPosts", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getFeed", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ type: "uint256[]" }] },
  { name: "hasLiked", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }, { name: "user", type: "address" }], outputs: [{ type: "bool" }] },
  { name: "hasEchoed", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }, { name: "user", type: "address" }], outputs: [{ type: "bool" }] },
  { name: "totalPosts", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

type Post = { author: string; content: string; tag: string; likes: bigint; echoes: bigint; createdAt: bigint };

function PostCard({ id }: { id: bigint }) {
  const { address } = useAccount();
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getPost", args: [id] });
  const { data: liked } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasLiked", args: [id, address ?? "0x0000000000000000000000000000000000000000"] });
  const { data: echoed } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasEchoed", args: [id, address ?? "0x0000000000000000000000000000000000000000"] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const p = data as Post;
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontSize: 12, color: "#64748b" }}>{p.author.slice(0, 14)}...</span>
        <div style={{ display: "flex", gap: 6 }}>
          {p.tag && <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, background: ACCENT + "22", color: ACCENT }}>#{p.tag}</span>}
          <span style={{ fontSize: 11, color: "#64748b" }}>{new Date(Number(p.createdAt) * 1000).toLocaleString()}</span>
        </div>
      </div>
      <div style={{ fontSize: 15, marginBottom: 12, lineHeight: 1.5 }}>{p.content}</div>
      <div style={{ display: "flex", gap: 12 }}>
        <button style={{ background: "none", border: "none", cursor: "pointer", color: liked ? "#f87171" : "#64748b", fontSize: 13, display: "flex", alignItems: "center", gap: 4, padding: 0, opacity: isPending || isLoading ? 0.6 : 1 }}
          onClick={() => !liked && writeContract({ address: ADDR, abi: ABI, functionName: "like", args: [id] })} disabled={!!liked || isPending || isLoading}>
          ❤️ {p.likes.toString()}
        </button>
        <button style={{ background: "none", border: "none", cursor: "pointer", color: echoed ? ACCENT : "#64748b", fontSize: 13, display: "flex", alignItems: "center", gap: 4, padding: 0, opacity: isPending || isLoading ? 0.6 : 1 }}
          onClick={() => !echoed && writeContract({ address: ADDR, abi: ABI, functionName: "echo", args: [id] })} disabled={!!echoed || isPending || isLoading}>
          🔁 {p.echoes.toString()}
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"feed" | "my" | "post">("feed");
  const [content, setContent] = useState("");
  const [tag, setTag] = useState("");
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: feed } = useReadContract({ address: ADDR, abi: ABI, functionName: "getFeed", args: [20n] });
  const { data: myPosts } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyPosts" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalPosts" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>📡 ChainEcho</div><div style={{ fontSize: 13, color: "#64748b" }}>Decentralized social feed • {total?.toString() ?? 0} posts</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to post & interact</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "feed")} onClick={() => setTab("feed")}>Feed</button>
            <button style={s.tab(tab === "my")} onClick={() => setTab("my")}>My Posts</button>
            <button style={s.tab(tab === "post")} onClick={() => setTab("post")}>Post</button>
          </div>
          {tab === "feed" && <div>{(feed as bigint[])?.length ? [...(feed as bigint[])].reverse().map(id => <PostCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No posts yet</div>}</div>}
          {tab === "my" && <div>{(myPosts as bigint[])?.length ? [...(myPosts as bigint[])].reverse().map(id => <PostCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>You haven't posted yet</div>}</div>}
          {tab === "post" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>New Post</div>
              <label style={s.label}>What's on your mind?</label>
              <textarea style={{ ...s.input, minHeight: 100, resize: "vertical" as const }} value={content} onChange={e => setContent(e.target.value)} placeholder="Share something with the chain..." maxLength={280} />
              <div style={{ fontSize: 12, color: "#64748b", marginBottom: 14, textAlign: "right" as const }}>{content.length}/280</div>
              <label style={s.label}>Tag (optional)</label>
              <input style={s.input} value={tag} onChange={e => setTag(e.target.value.replace(/[^a-zA-Z0-9]/g, ""))} placeholder="defi, nft, arc..." />
              <button style={{ ...s.btn, opacity: (isPending || confirming || !content.trim()) ? 0.6 : 1 }} onClick={() => { writeContract({ address: ADDR, abi: ABI, functionName: "post", args: [content, tag] }); setContent(""); setTag(""); }} disabled={isPending || confirming || !content.trim()}>
                {isPending || confirming ? "Posting..." : "Post to Chain 📡"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
