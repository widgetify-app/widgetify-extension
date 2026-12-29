export const getInitials = (title: string) => {
	return title
		.split(' ')
		.filter((word) => word.length > 0)
		.slice(0, 2)
		.map((word) => Array.from(word)[0])
		.join('')
		.toUpperCase()
}
