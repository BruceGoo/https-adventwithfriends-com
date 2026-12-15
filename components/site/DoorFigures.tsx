/** The site's code-drawn advent figures, shared by the guide pages. Each
 *  is drawn with the shared door-flow classes — no photograph, no stock
 *  image — and shows beside or under the prose what that section's text
 *  explains. */

/** The 24-door motif mid-December: six doors unlocked, the rest still
 *  shut — the paper countdown moved online. */
export function DoorDaysFigure() {
  return (
    <figure className="door-flow">
      <div className="door-flow-track" aria-hidden="true">
        <div className="door-flow-mini door-days">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} className={i < 6 ? "door-open" : undefined} />
          ))}
        </div>
        <div className="door-flow-steps">
          <span>1 Dec: door 1 unlocks</span>
          <span className="door-flow-arrow">→</span>
          <span>one a day</span>
          <span className="door-flow-arrow">→</span>
          <span>24 Dec: all open</span>
        </div>
      </div>
      <figcaption className="quiet">
        The same grid, six mornings in: doors 1–6 unlocked on the calendar&rsquo;s
        schedule, the rest still waiting — nothing can be opened early.
      </figcaption>
    </figure>
  );
}

/** The maker's empty canvas: twenty-four shut doors, the single share
 *  link, one door opening a day. */
export function MakerDoorsFigure() {
  return (
    <figure className="door-flow">
      <div className="door-flow-track">
        <div className="door-flow-mini door-days" aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} />
          ))}
        </div>
        <div className="door-flow-steps" aria-hidden="true">
          <span>Fill the 24 doors</span>
          <span>→</span>
          <span>One share link</span>
          <span>→</span>
          <span>A door a day</span>
        </div>
      </div>
      <figcaption className="quiet">
        Twenty-four shut doors first; then one link, and a new door opens every morning.
      </figcaption>
    </figure>
  );
}

/** The three delivery roads the guide names — link, embed, countdown —
 *  drawn as the same one-line flow. */
export function DeliveryFigure() {
  return (
    <figure className="door-flow">
      <div className="door-flow-track">
        <div className="door-flow-steps" aria-hidden="true">
          <span>Link — one address, opened daily</span>
          <span className="door-flow-arrow">→</span>
          <span>Embed — inside a page you run</span>
          <span className="door-flow-arrow">→</span>
          <span>Countdown — clock, then doors</span>
        </div>
      </div>
      <figcaption className="quiet">
        Three roads to the same filled calendar. The maker on the homepage
        produces the link, the plainest of the three.
      </figcaption>
    </figure>
  );
}
