<script>
  import { tick, untrack } from 'svelte';
  import Icon from './Icon.svelte';
  import Modal from './Modal.svelte';
  import { CATEGORY_COLORS, CATEGORY_ICONS } from '../lib/data.js';

  let { category = null, categories, onsave, onclose } = $props();

  let name = $state(untrack(() => category?.name ?? ''));
  let icon = $state(untrack(() => category?.icon ?? 'palette'));
  let color = $state(untrack(() => category?.color ?? CATEGORY_COLORS[0].value));
  let error = $state('');

  const previewName = $derived(name.trim() || '新分区');

  async function handleSubmit(event) {
    event.preventDefault();
    const nextName = name.trim();
    if (!nextName) {
      error = '请填写分区名称';
      await tick();
      document.getElementById('category-name')?.focus();
      return;
    }
    const duplicate = categories.some(
      (item) =>
        item.id !== category?.id &&
        item.name.trim().toLocaleLowerCase('zh-CN') === nextName.toLocaleLowerCase('zh-CN'),
    );
    if (duplicate) {
      error = '已经有同名分区了，换一个名称试试';
      await tick();
      document.getElementById('category-name')?.focus();
      return;
    }
    onsave({ name: nextName, icon, color });
  }
</script>

<Modal
  title={category ? '编辑分区' : '新建分区'}
  description="给分区起个名字，再挑一个喜欢的颜色和图标。"
  onclose={onclose}
>
  <form class="category-form" onsubmit={handleSubmit} novalidate>
    <div class="category-preview" style="--preview-accent: {color}">
      <span class="preview-tile">
        <Icon name={icon} size={25} />
      </span>
      <div class="preview-copy">
        <span>分区预览</span>
        <strong>{previewName}</strong>
      </div>
      <span class="preview-badge">实时预览</span>
    </div>

    <div class="field">
      <label class="field-label" for="category-name">
        <span>分区名称</span>
        <span class="field-count">{name.length}/16</span>
      </label>
      <input
        id="category-name"
        class={['field-input', Boolean(error) && 'invalid']}
        type="text"
        maxlength="16"
        placeholder="例如：设计灵感"
        autocomplete="off"
        data-autofocus
        bind:value={name}
        oninput={() => (error = '')}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? 'category-name-error' : undefined}
      />
      {#if error}
        <p class="field-error" id="category-name-error">
          <Icon name="error" size={14} />
          {error}
        </p>
      {/if}
    </div>

    <fieldset class="choice-block">
      <legend>主题颜色</legend>
      <div class="color-list">
        {#each CATEGORY_COLORS as option (option.value)}
          <button
            type="button"
            class={['color-swatch', color === option.value && 'selected']}
            style="--swatch: {option.value}; --swatch-ink: {option.ink ?? '#ffffff'}"
            aria-label={option.label}
            aria-pressed={color === option.value}
            title={option.label}
            onclick={() => (color = option.value)}
          >
            <Icon name="check" size={18} />
          </button>
        {/each}
      </div>
    </fieldset>

    <fieldset class="choice-block">
      <legend>分区图标</legend>
      <div class="icon-list">
        {#each CATEGORY_ICONS as option (option.name)}
          <button
            type="button"
            class={['icon-option', icon === option.name && 'selected']}
            style="--option-accent: {color}"
            aria-label={option.label}
            aria-pressed={icon === option.name}
            title={option.label}
            onclick={() => (icon = option.name)}
          >
            <Icon name={option.name} size={22} />
          </button>
        {/each}
      </div>
    </fieldset>

    <div class="form-footer">
      <span></span>
      <div class="footer-actions">
        <button type="button" class="btn btn-ghost" onclick={onclose}>取消</button>
        <button type="submit" class="btn btn-primary">
          <Icon name="check" size={18} />
          <span>{category ? '保存修改' : '创建分区'}</span>
        </button>
      </div>
    </div>
  </form>
</Modal>

<style>
  .category-form {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .category-preview {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 16px;
    background: color-mix(in srgb, var(--preview-accent) 9%, white);
    border: 1px solid color-mix(in srgb, var(--preview-accent) 16%, white);
    border-radius: 18px;
    transition:
      background-color 0.2s ease,
      border-color 0.2s ease;
  }

  .preview-tile {
    display: grid;
    place-items: center;
    flex: 0 0 44px;
    width: 44px;
    height: 44px;
    color: #fff;
    background: var(--preview-accent);
    border-radius: 14px;
    box-shadow: 0 10px 20px -12px color-mix(in srgb, var(--preview-accent) 70%, transparent);
    transition: background-color 0.2s ease;
  }

  .preview-copy {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  .preview-copy span {
    color: var(--text-tertiary);
    font-size: 11.5px;
    line-height: 1.4;
    letter-spacing: 0.04em;
  }

  .preview-copy strong {
    overflow: hidden;
    color: var(--text);
    font-family: var(--font-display);
    font-size: 16px;
    font-weight: 600;
    line-height: 1.4;
    letter-spacing: -0.01em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .preview-badge {
    display: inline-flex;
    align-items: center;
    flex: 0 0 auto;
    height: 26px;
    padding: 0 10px;
    margin-left: auto;
    color: color-mix(in srgb, var(--preview-accent) 55%, var(--text));
    font-size: 11.5px;
    font-weight: 500;
    line-height: 1;
    white-space: nowrap;
    background: rgba(255, 255, 255, 0.72);
    border-radius: 999px;
  }

  .choice-block {
    min-width: 0;
    padding: 0;
    margin: 0;
    border: 0;
  }

  .choice-block legend {
    padding: 0;
    margin-bottom: 11px;
    color: #3c4043;
    font: 500 13px/1.3 var(--font-body);
  }

  .color-list {
    display: flex;
    flex-wrap: wrap;
    gap: 13px;
    padding: 4px 4px 5px;
  }

  .color-swatch {
    position: relative;
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    padding: 0;
    color: var(--swatch-ink, #fff);
    background: var(--swatch);
    border: 0;
    border-radius: 50%;
    box-shadow: 0 0 0 1px rgba(32, 33, 36, 0.04);
    cursor: pointer;
    transition:
      transform 0.18s ease,
      box-shadow 0.18s ease;
  }

  .color-swatch:hover {
    transform: scale(1.08);
  }

  .color-swatch :global(.icon) {
    opacity: 0;
    filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.2));
    transform: scale(0.5);
    transition:
      opacity 0.16s ease,
      transform 0.16s ease;
  }

  .color-swatch.selected :global(.icon) {
    opacity: 1;
    transform: scale(1);
  }

  .color-swatch.selected {
    box-shadow:
      0 0 0 2px #fff,
      0 0 0 4px var(--swatch),
      0 8px 16px -10px var(--swatch);
  }

  .color-swatch:focus-visible {
    outline: 3px solid color-mix(in srgb, var(--swatch) 45%, white);
    outline-offset: 4px;
  }

  .icon-list {
    display: grid;
    grid-template-columns: repeat(9, minmax(0, 1fr));
    gap: 8px;
  }

  .icon-option {
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    padding: 0;
    color: var(--text-secondary);
    background: var(--surface-muted);
    border: 1px solid transparent;
    border-radius: 13px;
    cursor: pointer;
    transition:
      color 0.18s ease,
      background-color 0.18s ease,
      border-color 0.18s ease,
      transform 0.18s ease;
  }

  .icon-option:hover {
    color: var(--text);
    background: #fff;
    border-color: var(--outline);
    transform: translateY(-1px);
  }

  .icon-option.selected {
    color: var(--option-accent);
    background: color-mix(in srgb, var(--option-accent) 11%, white);
    border-color: color-mix(in srgb, var(--option-accent) 45%, white);
    box-shadow: 0 6px 12px -10px color-mix(in srgb, var(--option-accent) 50%, transparent);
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

  @media (max-width: 560px) {
    .icon-list {
      grid-template-columns: repeat(6, minmax(0, 1fr));
    }

    .preview-badge {
      display: none;
    }
  }
</style>
