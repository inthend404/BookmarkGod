<script>
  import { tick } from 'svelte';
  import Icon from './Icon.svelte';

  let { title, description = '', size = 'md', onclose, children } = $props();
  let panel = $state(null);
  const titleId = `dialog-title-${Math.random().toString(36).slice(2, 10)}`;

  $effect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    tick().then(() => {
      if (!panel) return;
      const target =
        panel.querySelector('[data-autofocus]') ??
        panel.querySelector('button, input, select, textarea, a[href]');
      target?.focus();
    });
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  });

  function getFocusable() {
    if (!panel) return [];
    return [
      ...panel.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ].filter((element) => element.offsetParent !== null);
  }

  function handleKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onclose();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = getFocusable();
    if (!focusable.length) {
      event.preventDefault();
      panel?.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panel || !panel?.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }
</script>

<div class="modal-layer">
  <button
    type="button"
    class="modal-scrim"
    tabindex="-1"
    aria-label="关闭对话框"
    onclick={onclose}
  ></button>
  <div
    class="modal-panel size-{size}"
    role="dialog"
    aria-modal="true"
    aria-labelledby={titleId}
    tabindex="-1"
    bind:this={panel}
    onkeydown={handleKeydown}
  >
    <header class="modal-head">
      <div class="modal-heading">
        <h2 id={titleId}>{title}</h2>
        {#if description}
          <p>{description}</p>
        {/if}
      </div>
      <button
        type="button"
        class="icon-btn modal-close"
        onclick={onclose}
        aria-label="关闭对话框"
      >
        <Icon name="close" size={22} />
      </button>
    </header>
    <div class="modal-body">
      {@render children()}
    </div>
  </div>
</div>

<style>
  .modal-layer {
    position: fixed;
    inset: 0;
    z-index: 100;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: 24px 16px;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .modal-scrim {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    background: rgba(24, 32, 45, 0.42);
    backdrop-filter: blur(6px);
    cursor: default;
    animation: scrim-in 0.22s ease both;
  }

  .modal-panel {
    position: relative;
    z-index: 1;
    width: min(100%, 600px);
    margin: auto 0;
    background: var(--surface);
    border: 1px solid rgba(255, 255, 255, 0.8);
    border-radius: 28px;
    box-shadow:
      0 36px 80px -28px rgba(20, 28, 40, 0.42),
      0 12px 28px -16px rgba(20, 28, 40, 0.18);
    outline: none;
    animation: panel-in 0.28s cubic-bezier(0.2, 0, 0, 1) both;
  }

  .modal-panel.size-sm {
    width: min(100%, 440px);
  }

  .modal-panel.size-md {
    width: min(100%, 620px);
  }

  .modal-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    padding: 26px 28px 0;
  }

  .modal-heading {
    min-width: 0;
  }

  .modal-heading h2 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 23px;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.02em;
    color: var(--text);
  }

  .modal-heading p {
    margin: 7px 0 0;
    font-size: 13.5px;
    line-height: 1.6;
    color: var(--text-secondary);
  }

  .modal-close {
    flex-shrink: 0;
    margin: -6px -8px 0 0;
    color: var(--text-secondary);
  }

  .modal-body {
    padding: 22px 28px 28px;
  }

  @keyframes scrim-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  @keyframes panel-in {
    from {
      opacity: 0;
      transform: translateY(14px) scale(0.985);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }

  @media (max-width: 560px) {
    .modal-layer {
      padding: 14px 12px;
    }

    .modal-panel {
      border-radius: 24px;
    }

    .modal-head {
      padding: 22px 20px 0;
    }

    .modal-heading h2 {
      font-size: 21px;
    }

    .modal-body {
      padding: 20px 20px 22px;
    }
  }
</style>
