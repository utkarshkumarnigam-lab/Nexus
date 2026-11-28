// Global CSS module declaration for TypeScript
declare module '*.css' {
  const content: Record<string, string>;
  export default content;
}

// SVG asset declaration
declare module '*.svg' {
  const ReactComponent: React.FunctionComponent<React.SVGAttributes<SVGElement>>;
  export { ReactComponent };
  const src: string;
  export default src;
}

// Image assets
declare module '*.png' {
  const src: string;
  export default src;
}

declare module '*.jpg' {
  const src: string;
  export default src;
}
