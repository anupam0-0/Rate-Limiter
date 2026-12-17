/*
 * From Uiverse.io by Praashoo7 - https://uiverse.io/Praashoo7/fat-horse-65
 * MIT License, Copyright (c) Praashoo7 (Prashant)
 */

import Link from "next/link";

import styles from "@/components/not-found-tv.module.css";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-6 overflow-hidden py-8 text-center">
      <div className={styles.main_wrapper}>
        <div className={styles.main}>
          <div className={styles.antenna}>
            <div className={styles.antenna_shadow} />
            <div className={styles.a1} />
            <div className={styles.a1d} />
            <div className={styles.a2} />
            <div className={styles.a2d} />
          </div>
          <div className={styles.tv}>
            <div>
              <svg
                className={styles.curve_svg}
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 189.929 189.929"
                aria-hidden="true"
              >
                <path d="M70.343,70.343c-30.554,30.553-44.806,72.7-39.102,115.635l-29.738,3.951C-5.442,137.659,11.917,86.34,49.129,49.13C86.34,11.918,137.664-5.445,189.928,1.502l-3.95,29.738C143.041,25.54,100.895,39.789,70.343,70.343z" />
              </svg>
            </div>
            <div className={styles.display_div}>
              <div className={styles.screen_out}>
                <div className={styles.screen_out1}>
                  <div className={styles.screen}>
                    <span className={styles.notfound_text}>NOT FOUND</span>
                  </div>
                  <div className={styles.screenM}>
                    <span className={styles.notfound_text}>NOT FOUND</span>
                  </div>
                </div>
              </div>
            </div>
            <div className={styles.lines}>
              <div className={styles.line1} />
              <div className={styles.line2} />
              <div className={styles.line3} />
            </div>
            <div className={styles.buttons_div}>
              <div className={styles.b1}>
                <div />
              </div>
              <div className={styles.b2} />
              <div className={styles.speakers}>
                <div className={styles.g1}>
                  <div className={styles.g11} />
                  <div className={styles.g12} />
                  <div className={styles.g13} />
                </div>
                <div className={styles.g} />
                <div className={styles.g} />
              </div>
            </div>
          </div>
          <div className={styles.bottom}>
            <div className={styles.base1} />
            <div className={styles.base2} />
            <div className={styles.base3} />
          </div>
        </div>
        <div className={styles.text_404} aria-hidden="true">
          <div className={styles.text_4041}>4</div>
          <div className={styles.text_4042}>0</div>
          <div className={styles.text_4043}>4</div>
        </div>
      </div>

      <div className="space-y-1 text-sm text-muted-foreground">
        <p>This route isn&apos;t tuned to any lab in Traffic Lab.</p>
      </div>
    </div>
  );
}
