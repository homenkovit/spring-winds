/** For a <script> with data. A title with "</script>" in it must not end the element. */
export const scriptJson = (data: unknown) => JSON.stringify(data).replaceAll("<", "\\u003c");
