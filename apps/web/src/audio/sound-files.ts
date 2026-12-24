const files = import.meta.glob<string>('../assets/sounds/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** Address of each sound file, by sound ID. */
export const soundUrls: ReadonlyMap<string, string> = new Map(
  Object.entries(files).map(([path, url]) => [path.replace(/^.*\/|\.mp3$/g, ''), url]),
);
