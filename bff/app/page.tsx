export default function Home() {
  return (
    <main style={{ fontFamily: "monospace", padding: 32 }}>
      <h1>Nova TV BFF</h1>
      <p>
        Screen JSON: <code>GET /api/screen/home</code>
      </p>
      <p>
        Variant demo: <code>GET /api/screen/home?variant=scifi_first</code>
      </p>
    </main>
  );
}
