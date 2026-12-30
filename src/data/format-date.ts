export const formatDate = (date: string) =>
	new Date(date).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
