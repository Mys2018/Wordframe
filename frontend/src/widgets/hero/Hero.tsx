import styles from './Hero.module.css';

export function Hero() {
  return (
    <section className={styles.hero}>
      <div className={styles.hcopy}>
        <h1>
          Слова в <em>контексте.</em>
        </h1>
        <p>Учи слова в обе стороны и тренируй грамматику.</p>
      </div>
      <div className={styles.art} aria-hidden="true">
        <div className={styles.orbit} />
        <div className={styles.deck}>
          <div className={styles.record}>
            <div className={styles.label}>
              <b>WF</b>
            </div>
          </div>
          <div className={styles.dial} />
          <div className={styles.arm} />
          <div className={styles.switch} />
          <div className={styles.vents} />
        </div>
      </div>
    </section>
  );
}
