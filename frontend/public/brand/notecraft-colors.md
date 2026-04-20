# NoteCraft brand colors

## Tailwind-ready colors
```ts
export const noteCraftColors = {
  bg: "#020B3A",
  panel: "#1D3A9A",
  panelTop: "#4F83E8",
  text: "#86C2FF",
  accent: "#A9D8FF",
  shadow: "#07123D",
  muted: "#78AFFF",
}
```

## Suggested Tailwind extension
```ts
// tailwind.config.ts
extend: {
  colors: {
    notecraft: {
      bg: "#020B3A",
      panel: "#1D3A9A",
      "panel-top": "#4F83E8",
      text: "#86C2FF",
      accent: "#A9D8FF",
      shadow: "#07123D",
      muted: "#78AFFF",
    },
  },
}
```