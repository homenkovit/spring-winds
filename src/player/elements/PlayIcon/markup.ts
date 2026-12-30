import { html } from "../html";
import { icon } from "../Icon/markup";
import styles from "./PlayIcon.module.css";

export const playIcon = (size: number) => html`
	${icon("play", { size, class: styles.play })}
	${icon("pause", { size, class: styles.pause })}
`;
