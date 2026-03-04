<script>
	import { Ajustes } from '$lib/conponentes/editor/app';
	import { themeNames } from 'svelte-monaco';

	const darkThemes = [
		'active4d',
		'all-hallows-eve',
		'amy',
		'birds-of-paradise',
		'blackboard',
		'brilliance-black',
		'brilliance-dull',
		'cobalt',
		'clouds-midnight',
		'espresso-libre',
		'idle',
		'katzenmilch',
		'lazy',
		'magicwb-amiga',
		'merbivore-soft',
		'merbivore',
		'monokai',
		'monokai-bright',
		'night-owl',
		'oceanic-next',
		'pastels-on-dark',
		'slush-and-poppies',
		'solarized-dark',
		'spacecadet',
		'sunburst',
		'tomorrow-night',
		'tomorrow-night-blue',
		'tomorrow-night-bright',
		'tomorrow-night-eighties',
		'twilight',
		'upstream-sunburst',
		'vibrant-ink',
		'zenburnesque',
		'vs-dark'
	];

	let { close } = $props();

	// Filter available themes to only include those in our dark list
	let availableThemes = $derived(themeNames.filter((t) => darkThemes.includes(t)));
</script>

<aside
	class="z-30 h-full w-80 border-r border-r-zinc-700 bg-zinc-800 p-4 max-md:fixed max-md:w-dvw"
>
	<nav class="flex items-center justify-between">
		<h2 class="mb-4 text-lg font-bold text-white">Configuración</h2>
		<button
			onclick={close}
			class="-mt-4 rounded-md p-1 text-neutral-500 transition-colors hover:bg-zinc-700 hover:text-white min-xl:hidden"
		>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				width="24"
				height="24"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.25"
				stroke-linecap="round"
				stroke-linejoin="round"
				class="icon icon-tabler icons-tabler-outline icon-tabler-circle-dashed-x"
				><path stroke="none" d="M0 0h24v24H0z" fill="none" /><path
					d="M8.56 3.69a9 9 0 0 0 -2.92 1.95"
				/><path d="M3.69 8.56a9 9 0 0 0 -.69 3.44" /><path
					d="M3.69 15.44a9 9 0 0 0 1.95 2.92"
				/><path d="M8.56 20.31a9 9 0 0 0 3.44 .69" /><path
					d="M15.44 20.31a9 9 0 0 0 2.92 -1.95"
				/><path d="M20.31 15.44a9 9 0 0 0 .69 -3.44" /><path
					d="M20.31 8.56a9 9 0 0 0 -1.95 -2.92"
				/><path d="M15.44 3.69a9 9 0 0 0 -3.44 -.69" /><path d="M14 14l-4 -4" /><path
					d="M10 14l4 -4"
				/></svg
			>
		</button>
	</nav>
	<div class="flex flex-col gap-6">
		<!-- Tema de la App -->

		<!-- Tema del Editor -->
		<article class="flex flex-col gap-2">
			<label for="theme" class="text-xs font-bold text-neutral-500 uppercase">Tema del Editor</label
			>
			<select
				id="theme"
				bind:value={$Ajustes.theme}
				class="w-full rounded-md border border-zinc-700 bg-zinc-900 p-2 text-sm text-white focus:ring-1 focus:ring-amber-500 focus:outline-none"
			>
				{#each availableThemes as theme}
					<option value={theme}>{theme}</option>
				{/each}
			</select>
		</article>

		<!-- Tamaño de Fuente -->
		<article class="flex flex-col gap-2">
			<div class="flex items-center justify-between">
				<label for="fontSize" class="text-xs font-bold text-neutral-500 uppercase"
					>Tamaño de Fuente</label
				>
				<span class="text-xs text-neutral-400">{$Ajustes.fontSize}px</span>
			</div>
			<input
				id="fontSize"
				type="range"
				min="10"
				max="30"
				step="1"
				bind:value={$Ajustes.fontSize}
				class="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-zinc-700 accent-amber-500"
			/>
		</article>

		<!-- Opciones del Cursor -->
		<article class="flex flex-col gap-3">
			<label class="text-xs font-bold text-neutral-500 uppercase">Cursor</label>
			<div class="flex flex-col gap-2">
				<!-- Estilo del Cursor -->
				<label
					for="cursorStyle"
					class="flex cursor-pointer items-center justify-between rounded-md p-1 hover:bg-zinc-700/30"
				>
					<span class="text-sm text-neutral-300">Estilo</span>
					<select
						id="cursorStyle"
						bind:value={$Ajustes.cursorStyle}
						class="bg-transparent text-xs text-amber-500 outline-none"
					>
						<option value="line">Línea</option>
						<option value="block">Bloque</option>
						<option value="underline">Subrayado</option>
						<option value="line-thin">Línea Fina</option>
						<option value="block-outline">Contorno</option>
						<option value="underline-thin">Subrayado Fino</option>
					</select>
				</label>

				<!-- Animación Suave -->
				<label
					class="flex cursor-pointer items-center justify-between rounded-md p-1 hover:bg-zinc-700/30"
				>
					<span class="text-sm text-neutral-300">Animación Suave</span>
					<select
						bind:value={$Ajustes.cursorSmoothCaretAnimation}
						class="bg-transparent text-xs text-amber-500 outline-none"
					>
						<option value="on">Activada</option>
						<option value="off">Desactivada</option>
					</select>
				</label>
			</div>
		</article>

		<!-- Opciones Rápidas -->
		<article class="flex flex-col gap-3">
			<label class="text-xs font-bold text-neutral-500 uppercase">Opciones del Editor</label>

			<div class="flex flex-col gap-2">
				<!-- Minimapa -->
				<label
					class="flex cursor-pointer items-center justify-between rounded-md p-1 hover:bg-zinc-700/30"
				>
					<span class="text-sm text-neutral-300">Minimapa</span>
					<input
						type="checkbox"
						bind:checked={$Ajustes.minimap.enabled}
						class="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-amber-500 focus:ring-amber-500 focus:ring-offset-zinc-800"
					/>
				</label>

				<!-- Word Wrap -->
				<label
					class="flex cursor-pointer items-center justify-between rounded-md p-1 hover:bg-zinc-700/30"
				>
					<span class="text-sm text-neutral-300">Ajuste de línea</span>
					<select
						bind:value={$Ajustes.wordWrap}
						class="bg-transparent text-xs text-amber-500 outline-none"
					>
						<option value="on">Activado</option>
						<option value="off">Desactivado</option>
					</select>
				</label>

				<!-- Line Numbers -->
				<label
					class="flex cursor-pointer items-center justify-between rounded-md p-1 hover:bg-zinc-700/30"
				>
					<span class="text-sm text-neutral-300">Números de línea</span>
					<select
						bind:value={$Ajustes.lineNumbers}
						class="bg-transparent text-xs text-amber-500 outline-none"
					>
						<option value="on">Visibles</option>
						<option value="off">Ocultos</option>
						<option value="relative">Relativos</option>
					</select>
				</label>
			</div>
		</article>
	</div>
</aside>
