// the marketplace, with a slot for a listing opened over it (@modal); opening /listings/<id> directly shows the full page
export default function ListingsLayout({ children, modal }) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}
