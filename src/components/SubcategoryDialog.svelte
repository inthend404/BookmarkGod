<script>
  import { tick, untrack } from 'svelte';
  import Icon from './Icon.svelte';
  import Modal from './Modal.svelte';

  let { category, subcategory = null, siblings = [], onsave, onclose } = $props();

  let name = $state(untrack(() => subcategory?.name ?? ''));
  let error = $state('');

  async function handleSubmit(event) {
    event.preventDefault();
    const nextName = name.trim();
    if (!nextName) {
      error = '请填写子分类名称';
      await tick();
      document.getElementById('subcategory-name')?.focus();
      return;
    }
    const duplicate = siblings.some(
      (item) =>
        item.id !== subcategory?.id &&
        item.name.trim().toLocaleLowerCase('zh-CN') === nextName.toLocaleLowerCase('zh-CN'),
    );
    if (duplicate) {
      error = '已经有同名子分类了，换一个名称试试';
      await tick();
      document.getElementById('subcategory-name')?.focus();
      return;
    }
    onsave({ name: nextName });
  }
</script>

<Modal
  title={subcategory ? '编辑子分类' : '新建子分类'}
  description={`子分类会显示在「${category.name}」下方，用来整理更具体的网站。`}
  size="sm"
  onclose={onclose}
>
  <form class="subcategory-form" onsubmit={handleSubmit} novalidate>
    <div class="parent-card" style="--accent: {category.color}">
      <span class="parent-icon">
        <Icon name={category.icon} size={22} />
      </span>
      <div class="parent-copy">
        <span>所属分区</span>
        <strong>{category.name}</strong>
      </div>
      <span class="parent-badge">父级分区</span>
    </div>

    <div class="field">
      <label class="field-label" for="subcategory-name">
        <span>子分类名称</span>
        <span class="field-count">{name.length}/16</span>
      </label>
      <input
        id="subcategory-name"
        class={['field-input', Boolean(error) && 'invalid']}
        type="text"
        maxlength="16"
        placeholder="例如：界面设计"
        autocomplete="off"
        data-autofocus
        bind:value={name}
        oninput={() => (error = '')}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? 'subcategory-name-error' : undefined}
      />
      {#if error}
        <p class="field-error" id="subcategory-name-error">
          <Icon name="error" size={14} />
          {error}
        </p>
      {/if}
    </div>

    <div class="form-footer">
      <span></span>
      <div class="footer-actions">
        <button type="button" class="btn btn-ghost" onclick={onclose}>取消</button>
        <button type="submit" class="btn btn-primary">
          <Icon name="check" size={18} />
          <span>{subcategory ? '保存修改' : '创建子分类'}</span>
        </button>
      </div>
    </div>
  </form>
</Modal>

<style>
  .subcategory-form {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .parent-card {
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 13px 14px;
    background: color-mix(in srgb, var(--accent) 8%, white);
    border: 1px solid color-mix(in srgb, var(--accent) 15%, white);
    border-radius: 16px;
  }

  .parent-icon {
    display: grid;
    place-items: center;
    flex: 0 0 40px;
    width: 40px;
    height: 40px;
    color: var(--accent);
    background: color-mix(in srgb, var(--accent) 13%, white);
    border-radius: 13px;
  }

  .parent-copy {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .parent-copy span {
    color: var(--text-tertiary);
    font-size: 11.5px;
    line-height: 1.4;
  }

  .parent-copy strong {
    overflow: hidden;
    color: var(--text);
    font-family: var(--font-display);
    font-size: 15.5px;
    font-weight: 600;
    line-height: 1.4;
    letter-spacing: -0.01em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .parent-badge {
    display: inline-flex;
    align-items: center;
    flex: 0 0 auto;
    height: 26px;
    padding: 0 10px;
    margin-left: auto;
    color: var(--text-secondary);
    font-size: 11.5px;
    font-weight: 500;
    line-height: 1;
    white-space: nowrap;
    background: rgba(255, 255, 255, 0.76);
    border-radius: 999px;
  }

  .form-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 4px;
    padding-top: 18px;
    border-top: 1px solid var(--outline);
  }

  .footer-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-left: auto;
  }

  @media (max-width: 420px) {
    .parent-badge {
      display: none;
    }
  }
</style>
