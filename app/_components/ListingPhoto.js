export default function ListingPhoto({ src, alt, className, loading = "lazy" }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} loading={loading} decoding="async" />;
}
