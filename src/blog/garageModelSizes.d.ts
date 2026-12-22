// Download sizes in bytes by file name, built by garageModelSizes() in vite.plugins.ts.
declare module 'virtual:garage-model-sizes' {
  const sizes: Record<string, number>;
  export default sizes;
}
