import { Waves } from "@learnsphere/ui";

export default function NotFound() {
  return (
    <main>
      <section className="band blue not-found">
        <Waves y={0.6} />
        <div className="wrap">
          <h1>There is nothing here to grade.</h1>
          <p className="lede">Either the address has a typo, or this Passport has expired. We keep them for 120 days.</p>
          <a className="btn" href="/#lessons">
            Pick a lesson
          </a>
        </div>
      </section>
    </main>
  );
}
