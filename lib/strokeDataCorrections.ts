type StrokeCorrection = {
  strokeIndex: number;
  /** The exact upstream outline this replaces; any other outline is left alone. */
  upstream: string;
  stroke: string;
  median: number[][];
};

/**
 * Modifications (2026-12-30) to the locked chanind/hanzi-writer-data outlines, which
 * derive from the Arphic fonts and stay under the Arphic Public License.
 *
 * 开 研 笄 岍: upstream starts the left-falling stroke of 开 below its first
 * horizontal, leaving a gap. GF 0023-2020 shows it starting at that horizontal.
 * 开 also gets a longer first horizontal: upstream draws it at half the length of the
 * second, well short of the proportion in GF 0023-2020.
 */
const CORRECTIONS: Readonly<Record<string, readonly StrokeCorrection[]>> = {
  开: [{
    strokeIndex: 0,
    upstream: "M 612 685 Q 634 691 660 694 Q 717 706 726 713 Q 736 722 731 731 Q 724 744 693 753 Q 663 760 557 728 Q 431 700 324 691 Q 284 687 312 667 Q 355 640 417 652 Q 487 665 561 677 L 612 685 Z",
    stroke: "M 612 685 Q 650 691 700 699 Q 766 712 776 720 Q 786 729 781 738 Q 774 751 743 760 Q 713 767 577 731 Q 431 698 264 683 Q 224 679 252 659 Q 295 632 367 643 Q 467 660 561 677 L 612 685 Z",
    median: [[255, 673], [278, 666], [340, 664], [634, 716], [744, 735], [769, 732]],
  }, {
    strokeIndex: 2,
    upstream: "M 407 421 Q 411 464 413 514 Q 417 535 419 546 Q 425 568 403 578 Q 354 603 337 601 Q 316 597 333 574 Q 354 535 350 414 L 347 366 Q 347 245 264 128 Q 216 77 200 61 Q 185 48 182 41 Q 179 34 192 34 Q 208 34 230 49 Q 273 77 300 106 Q 373 187 394 314 Q 398 342 403 375 L 407 421 Z",
    stroke: "M 407 421 Q 414 490 422 566 Q 427 590 433 608 Q 438 630 420 642 Q 398 658 376 670 Q 351 674 357 657 Q 367 636 365 590 Q 360 510 350 414 L 347 366 Q 347 245 264 128 Q 216 77 200 61 Q 185 48 182 41 Q 179 34 192 34 Q 208 34 230 49 Q 273 77 300 106 Q 373 187 394 314 Q 398 342 403 375 L 407 421 Z",
    median: [[366, 665], [389, 640], [398, 606], [391, 520], [378, 400], [357, 262], [332, 196], [281, 115], [229, 66], [190, 42]],
  }],
  研: [{
    strokeIndex: 7,
    upstream: "M 569 424 Q 575 523 579 545 Q 585 564 565 573 Q 520 595 507 592 Q 488 589 503 569 Q 524 535 520 416 L 518 375 Q 518 279 454 176 Q 433 146 387 101 Q 374 89 371 83 Q 370 76 380 77 Q 395 77 413 91 Q 453 118 476 143 Q 548 224 566 386 L 569 424 Z",
    stroke: "M 569 424 Q 577 500 586 578 Q 590 598 594 610 Q 599 630 581 640 Q 556 652 534 660 Q 514 663 520 648 Q 531 628 530 588 Q 525 500 520 416 L 518 375 Q 518 279 454 176 Q 433 146 387 101 Q 374 89 371 83 Q 370 76 380 77 Q 395 77 413 91 Q 453 118 476 143 Q 548 224 566 386 L 569 424 Z",
    median: [[527, 655], [551, 630], [560, 600], [553, 520], [547, 437], [532, 308], [505, 225], [480, 180], [434, 125], [378, 84]],
  }],
  笄: [{
    strokeIndex: 8,
    upstream: "M 408 295 Q 409 316 413 338 Q 417 357 419 369 Q 426 388 406 399 Q 360 424 344 422 Q 325 419 339 397 Q 355 370 350 288 L 348 253 Q 348 154 271 69 Q 268 68 266 64 Q 256 52 244 43 Q 231 30 227 24 Q 224 17 236 17 Q 267 17 322 66 Q 382 126 403 260 L 408 295 Z",
    stroke: "M 408 295 Q 411 335 417 372 Q 421 392 425 403 Q 431 424 414 434 Q 386 450 366 460 Q 344 463 350 447 Q 361 425 358 385 Q 354 340 350 288 L 348 253 Q 348 154 271 69 Q 268 68 266 64 Q 256 52 244 43 Q 231 30 227 24 Q 224 17 236 17 Q 267 17 322 66 Q 382 126 403 260 L 408 295 Z",
    median: [[358, 454], [380, 430], [390, 403], [383, 330], [374, 237], [364, 188], [337, 123], [311, 84], [277, 50], [234, 24]],
  }],
  岍: [{
    strokeIndex: 5,
    upstream: "M 589 420 Q 593 498 600 535 Q 606 554 586 564 Q 540 588 525 585 Q 506 581 522 560 Q 541 524 537 413 L 534 369 Q 522 213 407 110 Q 394 97 390 92 Q 389 85 400 85 Q 415 85 435 99 Q 472 124 496 149 Q 565 225 585 380 L 589 420 Z",
    stroke: "M 589 420 Q 595 490 604 562 Q 607 580 611 590 Q 616 610 598 620 Q 574 632 552 640 Q 532 643 538 628 Q 549 608 547 570 Q 541 495 537 413 L 534 369 Q 522 213 407 110 Q 394 97 390 92 Q 389 85 400 85 Q 415 85 435 99 Q 472 124 496 149 Q 565 225 585 380 L 589 420 Z",
    median: [[545, 636], [568, 612], [577, 585], [569, 480], [560, 374], [540, 274], [512, 208], [478, 157], [434, 115], [397, 92]],
  }],
};

/** Applies the reviewed correction for a glyph, if any, to validated upstream stroke data. */
export function correctStrokeData<T extends { strokes: string[]; medians?: number[][][] }>(glyph: string, data: T): T {
  const fixes = CORRECTIONS[glyph];
  if (!fixes || fixes.some((fix) => data.strokes[fix.strokeIndex] !== fix.upstream)) return data;
  const byIndex = new Map(fixes.map((fix) => [fix.strokeIndex, fix]));
  return {
    ...data,
    strokes: data.strokes.map((stroke, index) => byIndex.get(index)?.stroke ?? stroke),
    ...(data.medians && {
      medians: data.medians.map((median, index) => byIndex.get(index)?.median ?? median),
    }),
  };
}
