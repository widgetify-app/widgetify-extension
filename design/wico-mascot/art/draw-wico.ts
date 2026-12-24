import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const SIZE = 44
const ORIGIN = 8
const SNOW_FRAMES = 24
const SKI_FRAMES = 26

type Test = (x: number, y: number) => boolean
type Point = [number, number]
type Arm = [number, number, number, number]
type Layer = ReturnType<typeof createLayer>

interface Body {
	eyes: 'open' | 'blink' | 'joy'
	mouth: 'smile' | 'laugh'
	leftArm: Arm
	rightArm: Arm
	look?: number
	head?: Point
	lift?: number
	raisedFoot?: 'left' | 'right'
	scarf?: 'hang' | 'wave-1' | 'wave-2'
	goggles?: boolean
}

const COLOR = {
	outline: '#8d95bd',
	white: '#ffffff',
	shade: '#e2e6f6',
	fold: '#cdd3ea',
	ink: '#262a40',
	blush: '#ffb9c4',
	mouth: '#e8505f',
	jacket: '#536dfe',
	jacketShade: '#3f55d8',
	navy: '#2b3158',
	spark: '#ffc93c',
	note: '#7f93ff',
	scarf: '#ff6b7a',
	scarfShade: '#d9465b',
	lens: '#ffb347',
	lensShine: '#ffe0a3',
	ski: '#ffc93c',
	skiShade: '#d99a1c',
	pine: '#3fae7a',
	pineShade: '#2c8a5e',
	trunk: '#8a5a44',
}

const LEFT: Record<'down' | 'out' | 'up', Arm> = {
	down: [9.2, 25.6, 7.4, 29.4],
	out: [9.2, 25.6, 4.6, 27.4],
	up: [9.2, 26, 4, 23.4],
}
const RIGHT: Record<'down' | 'out' | 'up' | 'high', Arm> = {
	down: [18.8, 25.6, 20.6, 29.4],
	out: [18.8, 25.6, 23.4, 27.4],
	up: [18.8, 26, 24, 23.4],
	high: [18.8, 26, 24.6, 20.6],
}

const roundRect =
	(x: number, y: number, w: number, h: number, r: number): Test =>
	(px, py) => {
		if (px < x || px > x + w || py < y || py > y + h) return false

		const dx = Math.max(x + r - px, px - (x + w - r), 0)
		const dy = Math.max(y + r - py, py - (y + h - r), 0)

		return dx * dx + dy * dy <= r * r
	}

const limb =
	(x1: number, y1: number, x2: number, y2: number, r: number): Test =>
	(px, py) => {
		const length = (x2 - x1) ** 2 + (y2 - y1) ** 2
		const along = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / length
		const t = Math.min(Math.max(along, 0), 1)

		return Math.hypot(px - x1 - t * (x2 - x1), py - y1 - t * (y2 - y1)) <= r
	}

const disc =
	(x: number, y: number, r: number): Test =>
	(px, py) =>
		Math.hypot(px - x, py - y) <= r

const anyOf =
	(...tests: Test[]): Test =>
	(x, y) =>
		tests.some((test) => test(x, y))

const moved =
	(test: Test, dx: number, dy: number): Test =>
	(x, y) =>
		test(x - dx, y - dy)

const headShape = anyOf(
	roundRect(3.5, 12, 21, 12, 5),
	roundRect(3.5, 12, 21, 7, 0),
	roundRect(3.5, 4, 11.6, 16, 5.6),
	roundRect(16.4, 5.4, 8.1, 14, 4)
)
const torso = roundRect(8.6, 22.5, 10.8, 8.6, 2)
const leftLeg = anyOf(roundRect(9, 29, 4.2, 6, 1.2), roundRect(8.2, 33, 5, 2, 0.9))
const rightLeg = anyOf(roundRect(14.8, 29, 4.2, 6, 1.2), roundRect(14.8, 33, 5, 2, 0.9))

function createLayer(originX = 0, originY = 0) {
	const cells: (string | null)[][] = Array.from({ length: SIZE }, () =>
		Array(SIZE).fill(null)
	)

	const set = (x: number, y: number, color: string) => {
		const column = x + originX
		const row = y + originY

		if (cells[row] && column >= 0 && column < SIZE) cells[row][column] = color
	}

	const paint = (test: Test, color: string) => {
		for (let row = 0; row < SIZE; row++) {
			for (let column = 0; column < SIZE; column++) {
				if (test(column - originX + 0.5, row - originY + 0.5)) {
					cells[row][column] = color
				}
			}
		}
	}

	const shaded = (test: Test, light: string, dark: string, depth: number) => {
		paint(test, light)
		paint((x, y) => test(x, y) && !test(x + depth, y + depth * 0.8), dark)
	}

	const stamp = (x: number, y: number, pattern: string[], color: string) => {
		pattern.forEach((line, row) => {
			for (let column = 0; column < line.length; column++) {
				if (line[column] === '#') set(x + column, y + row, color)
			}
		})
	}

	const line = ([x1, y1]: Point, [x2, y2]: Point, color: string) => {
		const count = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1)

		for (let step = 0; step <= count; step++) {
			set(
				Math.round(x1 + ((x2 - x1) * step) / count),
				Math.round(y1 + ((y2 - y1) * step) / count),
				color
			)
		}
	}

	const outline = () => {
		const edge: Point[] = []

		for (let row = 0; row < SIZE; row++) {
			for (let column = 0; column < SIZE; column++) {
				const touches =
					cells[row - 1]?.[column] ||
					cells[row + 1]?.[column] ||
					cells[row][column - 1] ||
					cells[row][column + 1]

				if (!cells[row][column] && touches) edge.push([column, row])
			}
		}

		for (const [column, row] of edge) cells[row][column] = COLOR.outline
	}

	return { cells, set, paint, shaded, stamp, line, outline }
}

function merge(...layers: Layer[]): Layer {
	const result = createLayer()

	for (const { cells } of layers) {
		cells.forEach((row, y) => {
			row.forEach((color, x) => {
				if (color) result.set(x, y, color)
			})
		})
	}

	return result
}

function drawBody(body: Body): Layer {
	const layer = createLayer(ORIGIN, ORIGIN - (body.lift ?? 0))
	const { paint, shaded, stamp } = layer
	const [headX, headY] = body.head ?? [0, 0]
	const look = body.look ?? 0
	const head = moved(headShape, headX, headY)
	const face = (x: number, y: number, pattern: string[], color: string) =>
		stamp(x + headX, y + headY, pattern, color)

	const arm = ([x1, y1, x2, y2]: Arm) => {
		const at = (t: number): Point => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]

		paint(limb(...at(0.6), ...at(1), 1.9), COLOR.white)
		paint(limb(x1, y1, ...at(0.55), 1.75), COLOR.navy)
		paint(limb(x1, y1, ...at(0.35), 1.75), COLOR.jacket)
	}

	const leg = (shape: Test, raised: boolean) =>
		shaded(raised ? moved(shape, 0, -2) : shape, COLOR.white, COLOR.shade, 1.4)
	const arms = [body.leftArm, body.rightArm]
	const isRaised = ([, y1, , y2]: Arm) => y2 < y1

	leg(leftLeg, body.raisedFoot === 'left')
	leg(rightLeg, body.raisedFoot === 'right')
	shaded(torso, COLOR.jacket, COLOR.jacketShade, 1.6)
	paint((x, y) => torso(x, y) && y > 29.6, COLOR.navy)
	stamp(14, 24, ['#', '#', '#', '#', '#', '#'], COLOR.white)
	arms.filter((side) => !isRaised(side)).forEach(arm)

	shaded(head, COLOR.white, COLOR.shade, 2)
	paint(
		(x, y) =>
			head(x, y) && !head(x + 1.2, y) && x < 15.4 + headX && y < 13 + headY,
		COLOR.fold
	)
	arms.filter(isRaised).forEach(arm)

	const neck = 24 + Math.min(headY, 1)

	if (body.scarf) {
		stamp(9, neck - 1, [' ########## ', '############'], COLOR.scarf)
		stamp(10, neck + 1, ['##########'], COLOR.scarfShade)

		if (body.scarf === 'hang') {
			stamp(17, neck + 1, ['###', '###', '###', '# #'], COLOR.scarf)
		}
		if (body.scarf === 'wave-1') {
			stamp(20, neck - 2, ['   ####', '#######', '###    '], COLOR.scarf)
		}
		if (body.scarf === 'wave-2') {
			stamp(20, neck - 1, ['###    ', '#######', '   ####'], COLOR.scarf)
		}
	} else {
		stamp(11, neck, ['#######'], COLOR.navy)
	}

	layer.outline()

	if (body.goggles) {
		paint(
			(x, y) => head(x, y) && y > 10 + headY && y < 13 + headY,
			COLOR.navy
		)
		face(6, 10, ['######   ######', '######   ######'], COLOR.lens)
		face(7, 10, ['##       ##'], COLOR.lensShine)
	}

	if (body.eyes === 'joy') {
		face(8 + look, 15, [' # ', '# #', '# #'], COLOR.ink)
		face(16 + look, 15, [' # ', '# #', '# #'], COLOR.ink)
	} else if (body.eyes === 'blink') {
		face(8 + look, 16, ['###'], COLOR.ink)
		face(16 + look, 16, ['###'], COLOR.ink)
	} else {
		face(8 + look, 14, ['##', '##', '##', '##'], COLOR.ink)
		face(16 + look, 14, ['##', '##', '##', '##'], COLOR.ink)
	}

	if (body.mouth === 'laugh') {
		face(12 + look, 18, ['####'], COLOR.ink)
		face(12 + look, 19, ['####', ' ## '], COLOR.mouth)
	} else {
		face(12 + look, 19, ['#  #', ' ## '], COLOR.ink)
	}

	if (look > -2) face(5, 18, ['##'], COLOR.blush)
	face(19, 18, ['##'], COLOR.blush)

	return layer
}

function drawGround(top: (x: number) => number, speckles: Point[]): Layer {
	const layer = createLayer()
	const ground: Test = (x, y) => {
		const fromEdge = Math.min(x, SIZE - x)

		return y > top(x) + Math.max(0, 3 - fromEdge)
	}

	layer.paint(ground, COLOR.white)
	layer.paint((x, y) => ground(x, y) && y > SIZE - 1, COLOR.shade)
	for (const [x, y] of speckles) {
		if (ground(x + 0.5, y - 0.5)) layer.set(x, y, COLOR.fold)
	}
	layer.outline()

	return layer
}

function drawFlakes(index: number, frames: number): Layer {
	const layer = createLayer()
	const flakes: [number, number, number][] = [
		[2, 4, 1],
		[8, 30, 0],
		[13, 14, 1],
		[24, 38, 0],
		[31, 20, 1],
		[37, 6, 0],
		[41, 27, 1],
	]

	for (const [x, start, sway] of flakes) {
		const y = Math.floor(start + (index * SIZE) / frames) % SIZE
		const drift = Math.round(Math.sin(((index + start) / frames) * Math.PI * 2))

		layer.set(x + drift * sway, y, COLOR.note)
	}

	return layer
}

function drawBalls(index: number): Layer {
	const layers = [0, 4, 8].map((offset) => {
		const time = ((index + offset) % 12) / 12
		const layer = createLayer()
		const up = time / 0.75
		const back = (time - 0.75) / 0.25
		const [x, y] =
			time < 0.75
				? [37 - 30 * up, 28 - 4 * 24 * up * (1 - up)]
				: [7 + 30 * back, 29 + 7 * Math.sin(Math.PI * back)]

		layer.shaded(
			disc(Math.round(x), Math.round(y), 2.3),
			COLOR.white,
			COLOR.shade,
			1.4
		)
		layer.outline()

		return layer
	})

	return merge(...layers)
}

function snowFrame(index: number): Layer {
	const beat = index % 4
	const rightHand = [20.5, 22, 25, 23][beat]
	const leftHand = [23, 24.5, 23, 21.5][beat]
	const body = drawBody({
		eyes: index >= 14 && index < 20 ? 'joy' : index === 6 ? 'blink' : 'open',
		mouth: 'laugh',
		look: [1, 0, 0, -1][beat],
		head: [0, beat < 2 ? 0 : 1],
		lift: 1,
		leftArm: [9.2, 26, 2, leftHand],
		rightArm: [18.8, 26, 26, rightHand],
		scarf: 'hang',
	})
	const ground = drawGround(
		(x) => 42 - (Math.abs(x - 9) < 5 || Math.abs(x - 35) < 4 ? 1 : 0),
		[
			[6, 42],
			[20, 43],
			[36, 42],
		]
	)

	return merge(drawFlakes(index, SNOW_FRAMES), body, ground, drawBalls(index))
}

function drawPine(x: number, ground: number): Layer {
	const layer = createLayer()

	layer.stamp(x + 4, ground - 2, ['##', '##'], COLOR.trunk)
	layer.stamp(
		x,
		ground - 14,
		[
			'    ##    ',
			'   ####   ',
			'  ######  ',
			'   ####   ',
			'  ######  ',
			' ######## ',
			'  ######  ',
			' ######## ',
			'##########',
			' ######## ',
			'##########',
			'##########',
		],
		COLOR.pine
	)
	layer.stamp(
		x + 5,
		ground - 13,
		['##', '###', '##', '###', '####', '###', '####', '#####', '####', '#####', '#####'],
		COLOR.pineShade
	)
	layer.stamp(x + 3, ground - 14, [' ## ', '### '], COLOR.white)
	layer.stamp(x + 1, ground - 9, ['###'], COLOR.white)
	layer.stamp(x, ground - 6, ['###'], COLOR.white)

	return layer
}

function skiFrame(index: number): Layer {
	const groundTop = 40
	const travelled = index * 2
	const bump = travelled - 5
	const air = index >= 4 && index <= 19 ? Math.sin((Math.PI * (index - 4)) / 15) : 0
	const lift = Math.round(air * 6)
	const flying = lift >= 3
	const landing = index >= 20 && index <= 22
	const push = Math.sin((index / SKI_FRAMES) * Math.PI * 6)
	const standing = 5 + lift
	const tilt = index < 12 ? Math.min(lift, 3) : -Math.min(lift, 2)
	const skiRow = groundTop - 1 - lift

	const leftHand: Point = flying ? [3, 22.5] : [4.4 - push, 26.6 - push * 0.6]
	const rightHand: Point = flying ? [25, 22.5] : [22.6 - push, 26.6 + push * 0.6]
	const body = drawBody({
		eyes: flying ? 'joy' : 'open',
		mouth: flying || landing ? 'laugh' : 'smile',
		look: -2,
		head: [-1, landing ? 2 : flying ? 0 : 1],
		lift: standing,
		leftArm: [9.2, 25.6, ...leftHand],
		rightArm: [18.8, 25.6, ...rightHand],
		scarf: index % 4 < 2 ? 'wave-1' : 'wave-2',
		goggles: true,
	})

	const skis = createLayer()
	const ski = (x: number, row: number, color: string) => {
		skis.line([x, row - tilt], [x + 25, row], color)
		skis.line([x - 2, row - tilt - 2], [x - 1, row - tilt - 1], color)
	}

	ski(13, skiRow - 1, COLOR.skiShade)
	ski(9, skiRow, COLOR.ski)

	const poles = createLayer(ORIGIN, ORIGIN - standing)
	const pole = ([x, y]: Point) => {
		const from: Point = [Math.round(x), Math.round(y)]
		const to: Point = flying
			? [Math.round(x) + 9, Math.round(y) + 4]
			: [Math.round(x) + 5, 35]

		poles.line(from, to, COLOR.navy)
	}

	pole(leftHand)
	pole(rightHand)

	const world = (x: number) => ((x % 52) + 52) % 52
	const speckles: Point[] = [3, 16, 29, 42].map((x, order) => [
		world(x + travelled),
		order % 2 ? 42 : 43,
	])
	const ground = drawGround((x) => {
		const away = Math.abs(x - bump)

		return groundTop - (away < 3 ? 2 : away < 6 ? 1 : 0)
	}, speckles)

	const spray = createLayer()
	const puffs: Point[] = landing
		? [
				[34, 37],
				[37, 34],
				[40, 37],
				[39, 32],
				[5, 37],
				[3, 34],
			]
		: flying
			? []
			: index % 2
				? [
						[37, 38],
						[40, 36],
					]
				: [
						[38, 36],
						[41, 38],
					]

	for (const [x, y] of puffs) {
		spray.stamp(x, y, ['##', '##'], landing ? COLOR.white : COLOR.shade)
	}
	spray.outline()

	return merge(
		drawFlakes(index, SKI_FRAMES),
		drawPine(world(travelled + 30) - 9, groundTop),
		spray,
		poles,
		body,
		skis,
		ground
	)
}

function plain(body: Body, extra?: 'note-left' | 'note-right' | 'sparks'): Layer {
	const marks = createLayer(ORIGIN, ORIGIN)
	const note = [' ##', ' # ', ' # ', '## ']

	if (extra === 'note-right') marks.stamp(25, 0, note, COLOR.note)
	if (extra === 'note-left') marks.stamp(0, 0, note, COLOR.note)
	if (extra === 'sparks') {
		marks.stamp(0, 5, [' # ', '###', ' # '], COLOR.spark)
		marks.stamp(25, 3, [' # ', '###', ' # '], COLOR.spark)
	}

	return merge(drawBody(body), marks)
}

const calm = {
	eyes: 'open',
	mouth: 'smile',
	leftArm: LEFT.down,
	rightArm: RIGHT.down,
} as const
const joy = { eyes: 'joy', mouth: 'laugh' } as const
const { down, out, up } = RIGHT

const WINTER = {
	snowballs: Array.from({ length: SNOW_FRAMES }, (_, index) => snowFrame(index)),
	ski: Array.from({ length: SKI_FRAMES }, (_, index) => skiFrame(index)),
}

const REST_OF_THE_YEAR = {
	hello: [
		plain(calm),
		plain({ ...calm, head: [0, 1] }),
		plain({ ...calm, eyes: 'blink' }),
		plain({ ...calm, look: -2 }),
		plain({ ...calm, rightArm: up }),
		plain({ ...calm, rightArm: RIGHT.high }),
	],
	dance: [
		plain(
			{ ...joy, leftArm: LEFT.up, rightArm: out, head: [-1, 1], raisedFoot: 'right' },
			'note-right'
		),
		plain({ ...joy, leftArm: LEFT.out, rightArm: out, lift: 1 }),
		plain(
			{ ...joy, leftArm: LEFT.out, rightArm: up, head: [1, 1], raisedFoot: 'left' },
			'note-left'
		),
		plain({ ...joy, leftArm: LEFT.down, rightArm: down, head: [0, 2] }),
		plain({ ...joy, leftArm: LEFT.up, rightArm: up, lift: 3 }, 'sparks'),
	],
}

function crc32(bytes: Buffer): number {
	let crc = 0xffffffff

	for (const byte of bytes) {
		crc ^= byte
		for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
	}

	return (crc ^ 0xffffffff) >>> 0
}

function chunk(type: string, data: Buffer): Buffer {
	const body = Buffer.concat([Buffer.from(type, 'latin1'), data])
	const length = Buffer.alloc(4)
	const checksum = Buffer.alloc(4)

	length.writeUInt32BE(data.length)
	checksum.writeUInt32BE(crc32(body))

	return Buffer.concat([length, body, checksum])
}

function toPng(frames: Layer[]): Buffer {
	const palette = Object.values(COLOR)
	const header = Buffer.alloc(13)
	const rows: number[] = []

	header.writeUInt32BE(frames.length * SIZE, 0)
	header.writeUInt32BE(SIZE, 4)
	header.set([8, 3, 0, 0, 0], 8)

	for (let row = 0; row < SIZE; row++) {
		rows.push(0)
		for (const { cells } of frames) {
			for (const color of cells[row]) {
				rows.push(color ? palette.indexOf(color) + 1 : 0)
			}
		}
	}

	return Buffer.concat([
		Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
		chunk('IHDR', header),
		chunk('PLTE', Buffer.from(`000000${palette.map((c) => c.slice(1)).join('')}`, 'hex')),
		chunk('tRNS', Buffer.from([0])),
		chunk('IDAT', deflateSync(Buffer.from(rows), { level: 9 })),
		chunk('IEND', Buffer.alloc(0)),
	])
}

const write = (folder: string, sheets: Record<string, Layer[]>) => {
	for (const [name, frames] of Object.entries(sheets)) {
		writeFileSync(
			fileURLToPath(new URL(`${folder}/${name}.png`, import.meta.url)),
			toPng(frames)
		)
	}
}

write('../assets', { ...WINTER, ...REST_OF_THE_YEAR })
write('../../../src/assets/images/wico', WINTER)
