const assets = import.meta.glob('./assets/*.{png,jpg,jpeg,webp,svg}', {
  eager: true,
  import: 'default',
});

export function assetUrl(value) {
  if (!value || /^(https?:|data:)/.test(value)) return value;
  const name = value.split('/').pop();
  return assets[`./assets/${name}`] || value;
}