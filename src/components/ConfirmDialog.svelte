<script>
  import Icon from './Icon.svelte';
  import Modal from './Modal.svelte';

  let { title, heading, message, confirmLabel = '确认删除', onconfirm, onclose } = $props();
</script>

<Modal {title} size="sm" onclose={onclose}>
  <div class="confirm-copy">
    <span class="confirm-icon">
      <Icon name="delete" size={27} />
    </span>
    <h3>{heading}</h3>
    <p>{message}</p>
  </div>
  <div class="confirm-actions">
    <button type="button" class="btn btn-ghost" onclick={onclose} data-autofocus>
      取消
    </button>
    <button type="button" class="btn btn-danger" onclick={onconfirm}>
      <Icon name="delete" size={17} />
      <span>{confirmLabel}</span>
    </button>
  </div>
</Modal>

<style>
  .confirm-copy {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 2px 0 6px;
    text-align: center;
  }

  .confirm-icon {
    display: grid;
    place-items: center;
    width: 62px;
    height: 62px;
    margin-bottom: 16px;
    color: var(--danger);
    background: var(--danger-soft);
    border-radius: 20px;
  }

  .confirm-copy h3 {
    margin: 0;
    color: var(--text);
    font-family: var(--font-display);
    font-size: 18px;
    font-weight: 600;
    line-height: 1.4;
    letter-spacing: -0.015em;
  }

  .confirm-copy p {
    max-width: 300px;
    margin: 8px 0 0;
    color: var(--text-secondary);
    font-size: 13.5px;
    line-height: 1.65;
  }

  .confirm-actions {
    display: flex;
    justify-content: center;
    gap: 10px;
    margin-top: 24px;
  }

  .confirm-actions .btn {
    min-width: 108px;
  }
</style>
