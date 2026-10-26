// a listing photo; a plain <img>: uploaded photos come through app/listing-images with the member's session,
// which next/image's optimizer (fetching on the server, without cookies) can't do
export default function ListingPhoto({ src, alt, className, loading = "lazy" }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} loading={loading} decoding="async" />;
}
