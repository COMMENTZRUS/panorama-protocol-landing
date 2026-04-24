export function Footer(): JSX.Element {
  return (
    <footer
      style={{
        padding: 16,
        borderTop: "1px solid #4f3b84",
        marginTop: 24,
        fontSize: 12,
        opacity: 0.9,
        color: "#d8ccec",
      }}
    >
      © {new Date().getFullYear()} Panorama Protocol
    </footer>
  );
}



