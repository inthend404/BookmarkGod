<script>
  let { name, filled = false, size = 20 } = $props();
</script>

<span
  class={['icon', filled && 'filled']}
  style:font-size={`${size}px`}
  aria-hidden="true"
>{name}</span>
