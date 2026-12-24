export function RotateNotice() {
  return (
    <div className="rotate" role="alert">
      <svg
        viewBox="0 0 24 24"
        width="96"
        height="96"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <path
          fill="currentColor"
          d="M3 2h8v1h1v12h-1v1H3v-1H2V3h1zm1 2v9h6V4zM13 17h8v-6h-7v-1h8v1h1v9h-1v1H9v-1H8v-2h1v1h4zM15 3h3v1h1v1h1v2h1v1h-3V7h1V6h-1V5h-3z"
        />
      </svg>
      <h2>Turn your phone sideways</h2>
      <p>Aetheria is played in landscape. On a computer, make the window wider.</p>
    </div>
  );
}
