<script>
import {onMount} from "svelte"
	import Editor from '$lib/conponentes/editor/editor.svelte';
	import Header from '$lib/conponentes/header/header.svelte';
	import Visualizacion from '$lib/conponentes/visualizacion/visual.....svelte';
	import Chat from "$lib/conponentes/LLM/agente.svelte"
	import {Agente} from "$lib/conponentes/editor/app"
</script>

<main class="flex h-dvh w-dvw bg-zinc-950 max-sm:flex-col">
	<Header />
	<div
		class="grid h-full w-full snap-x snap-mandatory scroll overflow-hidden bg-neutral-800 max-md:grid-cols-[100%_100%] 
		
		{$Agente ? "grid-cols-[100%_100%] max-md:hidden":"grid-cols-2"}
		"
	>
		<Editor />
		<Visualizacion />
	</div>
	
	<Chat />
</main>
