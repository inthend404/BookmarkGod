<script>
  import { tick } from 'svelte';
  import Icon from './Icon.svelte';

  let {
    name,
    kindLabel,
    index,
    total,
    top,
    left,
    deleteDisabled = false,
    onaddchild = null,
    onedit,
    onmove,
    ondelete,
    onclose,
  } = $props();

  let menuEl = $state(null);

  $effect(() => {
    if (!menuEl) return;
    tick().then(() => menuEl?.querySelector('button:not([disabled])')?.focus());
  });

  function handleKeydown(event) {
    const items = [...(menuEl?.querySelectorAll('button:not([disabled])') ?? [])];
    const current = items.indexOf(document.activeElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onclose(true);
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (!items.length) return;
    let next = 0;
    if (event.key === 'ArrowDown') next = (current + 1) % items.length;
    if (event.key === 'ArrowUp') next = current <= 0 ? items.length - 1 : current - 1;
    if (event.key === 'End') next = items.length - 1;
    items[next]?.focus();
  }

  function handleFocusOut(event) {
    const next = event.relatedTarget;
    if (next instanceof Node && menuEl && !menuEl.contains(next)) onclose(false);
  }
</script>

<div class="menu-region" role="region" aria-label={`${name}${kindLabel}操作`}>
  <div class="menu-scrim">
    <button
      type="button"
      class="menu-scrim-btn"
      tabindex="-1"
      aria-label="关闭菜单"
      onclick={() => onclose(false)}
    ></button>
  </div>
  <div
    class="item-menu"
    role="menu"
    aria-label={`${name}${kindLabel}操作`}
    tabindex="-1"
    style="top: {top}px; left: {left}px"
    bind:this={menuEl}
    onkeydown={handleKeydown}
    onfocusout={handleFocusOut}
  >
    <button type="button" class="menu-item" role="menuitem" onclick={onedit}>
      <Icon name="edit" size={18} />
      <span>编辑{kindLabel}</span>
    </button>
    {#if onaddchild}
      <button type="button" class="menu-item" role="menuitem" onclick={onaddchild}>
        <Icon name="add" size={18} />
        <span>新建子分类</span>
      </button>
    {/if}
    <button
      type="button"
      class="menu-item"
      role="menuitem"
      disabled={index <= 0}
      onclick={() => onmove(-1)}
    >
      <Icon name="arrow_upward" size={18} />
      <span>上移{kindLabel}</span>
    </button>
    <button
      type="button"
      class="menu-item"
      role="menuitem"
      disabled={index >= total - 1}
      onclick={() => onmove(1)}
    >
      <Icon name="arrow_downward" size={18} />
      <span>下移{kindLabel}</span>
    </button>
    <div class="menu-divider" role="separator"></div>
    <button
      type="button"
      class="menu-item danger"
      role="menuitem"
      disabled={deleteDisabled}
      onclick={ondelete}
    >
      <Icon name="delete" size={18} />
      <span>删除{kindLabel}</span>
    </button>
  </div>
</div>

<style>
  .menu-scrim {
    position: fixed;
    inset: 0;
    z-index: 80;
  }

  .menu-scrim-btn {
    width: 100%;
    height: 100%;
    padding: 0;
    background: transparent;
    border: 0;
    cursor: default;
  }

  .item-menu {
    position: fixed;
    z-index: 81;
    width: 188px;
    padding: 6px;
    background: #fff;
    border: 1px solid var(--outline);
    border-radius: 16px;
    outline: none;
    box-shadow:
      0 22px 48px -18px rgba(32, 33, 36, 0.32),
      0 6px 16px -8px rgba(32, 33, 36, 0.12);
    animation: menu-in 0.16s cubic-bezier(0.2, 0, 0, 1) both;
  }

  .menu-item {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    height: 36px;
    padding: 0 10px;
    color: var(--text-secondary);
    font: 500 13px/1 var(--font-body);
    text-align: left;
    background: transparent;
    border: 0;
    border-radius: 10px;
    cursor: pointer;
    transition:
      color 0.15s ease,
      background-color 0.15s ease;
  }

  .menu-item :global(.icon) {
    color: var(--text-tertiary);
    transition: color 0.15s ease;
  }

  .menu-item:hover,
  .menu-item:focus {
    color: var(--text);
    background: #f3f6fb;
    outline: none;
  }

  .menu-item:hover :global(.icon),
  .menu-item:focus :global(.icon) {
    color: var(--text-secondary);
  }

  .menu-item.danger,
  .menu-item.danger :global(.icon) {
    color: var(--danger);
  }

  .menu-item.danger:hover,
  .menu-item.danger:focus {
    color: var(--danger);
    background: var(--danger-soft);
  }

  .menu-item:disabled {
    opacity: 0.36;
    cursor: not-allowed;
    background: transparent;
  }

  .menu-divider {
    height: 1px;
    margin: 5px 8px;
    background: var(--outline);
  }

  @keyframes menu-in {
    from {
      opacity: 0;
      transform: translateY(-5px) scale(0.97);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }
</style>
