<script>
  import { tick, untrack } from 'svelte';
  import Icon from './Icon.svelte';
  import Modal from './Modal.svelte';
  import { faviconUrl, normalizeUrl } from '../lib/url.js';

  let {
    site = null,
    categories,
    subcategories = [],
    defaultCategoryId,
    defaultSubcategoryId = '',
    onsave,
    ondelete,
    onclose,
  } = $props();

  let name = $state(untrack(() => site?.name ?? ''));
  let url = $state(untrack(() => site?.url ?? ''));
  let description = $state(untrack(() => site?.description ?? ''));
  let categoryId = $state(
    untrack(() => site?.categoryId ?? defaultCategoryId ?? categories[0]?.id ?? ''),
  );
  let subcategoryId = $state(
    untrack(() => {
      const initialCategoryId =
        site?.categoryId ?? defaultCategoryId ?? categories[0]?.id ?? '';
      const initialSubcategoryId = site?.subcategoryId ?? defaultSubcategoryId ?? '';
      return subcategories.some(
        (subcategory) =>
          subcategory.id === initialSubcategoryId &&
          subcategory.categoryId === initialCategoryId,
      )
        ? initialSubcategoryId
        : '';
    }),
  );
  let iconUrl = $state(untrack(() => site?.icon ?? ''));
  let errors = $state({});
  let iconError = $state('');
  let failedSrc = $state('');
  let loadedSrc = $state('');
  let confirmingDelete = $state(false);
  let fileInput = $state(null);
  let deleteLink = $state(null);
  let cancelDeleteButton = $state(null);

  const previewSrc = $derived(iconUrl.trim() || faviconUrl(url));
  const selectedCategory = $derived(
    categories.find((category) => category.id === categoryId) ?? categories[0],
  );
  const availableSubcategories = $derived(
    subcategories.filter((subcategory) => subcategory.categoryId === categoryId),
  );
  const previewReady = $derived(
    Boolean(previewSrc) && failedSrc !== previewSrc && loadedSrc === previewSrc,
  );
  const iconInputValue = $derived(iconUrl.startsWith('data:') ? '' : iconUrl);

  function clearError(field) {
    if (!errors[field]) return;
    errors = { ...errors, [field]: '' };
  }

  function clearIcon() {
    iconUrl = '';
    failedSrc = '';
    iconError = '';
  }

  function handleIconInput(event) {
    iconUrl = event.currentTarget.value;
    failedSrc = '';
    iconError = '';
  }

  function handleAutoIcon() {
    const normalized = normalizeUrl(url);
    if (!normalized) {
      iconError = '请先填写有效的网站地址，再自动获取图标。';
      return;
    }
    iconUrl = faviconUrl(normalized);
    failedSrc = '';
    iconError = '';
    clearError('url');
  }

  function readAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('read-failed'));
      reader.readAsDataURL(file);
    });
  }

  function loadImage(source) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('decode-failed'));
      image.src = source;
    });
  }

  async function handleFile(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    iconError = '';
    const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);
    const allowed = [
      'image/png',
      'image/jpeg',
      'image/webp',
      'image/svg+xml',
      'image/x-icon',
      'image/vnd.microsoft.icon',
    ];
    if (!allowed.includes(file.type) && !/\.(png|jpe?g|webp|svg|ico)$/i.test(file.name)) {
      iconError = '请选择 PNG、JPG、WebP、SVG 或 ICO 格式的图片。';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      iconError = '图片大小请控制在 2 MB 以内。';
      return;
    }
    if (isSvg) {
      try {
        iconUrl = await readAsDataUrl(file);
        failedSrc = '';
      } catch {
        iconError = '图片读取失败，请换一张图片再试。';
      }
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    try {
      const image = await loadImage(objectUrl);
      const size = 128;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('canvas-unavailable');
      const scale = Math.min(size / image.naturalWidth, size / image.naturalHeight);
      const width = image.naturalWidth * scale;
      const height = image.naturalHeight * scale;
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);
      let encoded = canvas.toDataURL('image/webp', 0.9);
      if (!encoded.startsWith('data:image/webp')) encoded = canvas.toDataURL('image/png');
      iconUrl = encoded;
      failedSrc = '';
    } catch {
      iconError = '图片读取失败，请换一张图片再试。';
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    const nextName = name.trim();
    const normalized = normalizeUrl(url);
    if (!nextName) nextErrors.name = '请填写网站的显示文本';
    if (!url.trim()) nextErrors.url = '请填写网站地址';
    else if (!normalized) nextErrors.url = '请输入完整的网址，例如 https://example.com';
    if (!categoryId || !categories.some((category) => category.id === categoryId)) {
      nextErrors.categoryId = '请选择一个分区';
    }
    errors = nextErrors;
    if (Object.keys(nextErrors).length) {
      await tick();
      const fieldId = nextErrors.name
        ? 'site-name'
        : nextErrors.categoryId
          ? 'site-category'
          : 'site-url';
      document.getElementById(fieldId)?.focus();
      return;
    }
    const selectedSubcategory = subcategories.find(
      (subcategory) =>
        subcategory.id === subcategoryId && subcategory.categoryId === categoryId,
    );
    onsave({
      name: nextName,
      url: normalized,
      description: description.trim(),
      categoryId,
      subcategoryId: selectedSubcategory?.id ?? null,
      icon: iconUrl.trim() || faviconUrl(normalized),
    });
  }

  function handleCategoryChange(event) {
    categoryId = event.currentTarget.value;
    clearError('categoryId');
    if (
      !subcategories.some(
        (subcategory) =>
          subcategory.id === subcategoryId && subcategory.categoryId === categoryId,
      )
    ) {
      subcategoryId = '';
    }
  }

  async function startDelete() {
    confirmingDelete = true;
    await tick();
    cancelDeleteButton?.focus();
  }

  async function cancelDelete() {
    confirmingDelete = false;
    await tick();
    deleteLink?.focus();
  }

  function handleDelete() {
    if (site) ondelete(site);
  }
</script>

<Modal
  title={site ? '编辑网站' : '添加网站'}
  description={site
    ? '更新图标、显示文本、简介、分区和子分类，修改会立即生效。'
    : '把一个新的网站收进你的导航，选好分区和子分类，随时可以回来调整。'}
  onclose={onclose}
>
  <form class="site-form" onsubmit={handleSubmit} novalidate>
    <div
      class="icon-editor"
      style="--preview-accent: {selectedCategory?.color ?? '#1a73e8'}"
    >
      <span class="icon-preview" aria-hidden="true">
        {#if previewSrc && failedSrc !== previewSrc}
          <img
            class={previewReady ? 'loaded' : undefined}
            src={previewSrc}
            alt=""
            onload={() => (loadedSrc = previewSrc)}
            onerror={() => (failedSrc = previewSrc)}
          />
        {/if}
        <span class="icon-preview-fallback">
          <Icon name={selectedCategory?.icon ?? 'language'} size={34} />
        </span>
      </span>
      <div class="icon-tools">
        <div class="icon-tools-head">
          <label class="field-label" for="site-icon-url">网站图标</label>
          <span class="field-hint">留空时自动使用网站图标</span>
        </div>
        <input
          id="site-icon-url"
          class="field-input icon-url-input"
          type="text"
          placeholder={iconUrl.startsWith('data:')
            ? '已上传本地图片，可重新上传或粘贴新链接'
            : '粘贴图标链接，或点击下方上传'}
          value={iconInputValue}
          oninput={handleIconInput}
          spellcheck="false"
          autocomplete="off"
          autocapitalize="off"
        />
        <div class="icon-actions">
          <button type="button" class="mini-btn" onclick={handleAutoIcon}>
            <Icon name="auto_awesome" size={16} />
            自动获取
          </button>
          <button type="button" class="mini-btn" onclick={() => fileInput?.click()}>
            <Icon name="upload" size={16} />
            上传图片
          </button>
          {#if iconUrl}
            <button type="button" class="mini-btn is-quiet" onclick={clearIcon}>
              <Icon name="close" size={15} />
              清除
            </button>
          {/if}
          <input
            bind:this={fileInput}
            class="file-input"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon,image/vnd.microsoft.icon,.png,.jpg,.jpeg,.webp,.svg,.ico"
            onchange={handleFile}
            tabindex="-1"
            aria-hidden="true"
          />
        </div>
        {#if iconError}
          <p class="icon-error" role="alert">
            <Icon name="error" size={15} />
            {iconError}
          </p>
        {/if}
      </div>
    </div>

    <div class="field-row">
      <div class="field">
        <label class="field-label" for="site-name">显示文本</label>
        <input
          id="site-name"
          class={['field-input', Boolean(errors.name) && 'invalid']}
          type="text"
          maxlength="40"
          placeholder="例如：GitHub"
          bind:value={name}
          oninput={() => clearError('name')}
          autocomplete="off"
          data-autofocus
          aria-invalid={errors.name ? 'true' : undefined}
          aria-describedby={errors.name ? 'site-name-error' : undefined}
        />
        {#if errors.name}
          <p class="field-error" id="site-name-error">
            <Icon name="error" size={14} />
            {errors.name}
          </p>
        {/if}
      </div>
      <div class="field">
        <label class="field-label" for="site-category">所属分区</label>
        <div class="select-wrap">
          <select
            id="site-category"
            class={['field-select', Boolean(errors.categoryId) && 'invalid']}
            value={categoryId}
            onchange={handleCategoryChange}
            aria-invalid={errors.categoryId ? 'true' : undefined}
            aria-describedby={errors.categoryId ? 'site-category-error' : undefined}
          >
            {#each categories as category (category.id)}
              <option value={category.id}>{category.name}</option>
            {/each}
          </select>
          <Icon name="expand_more" size={20} />
        </div>
        {#if errors.categoryId}
          <p class="field-error" id="site-category-error">
            <Icon name="error" size={14} />
            {errors.categoryId}
          </p>
        {/if}
      </div>
      <div class="field">
        <label class="field-label" for="site-subcategory">子分类</label>
        <div class="select-wrap">
          <select id="site-subcategory" class="field-select" bind:value={subcategoryId}>
            <option value="">不指定子分类</option>
            {#each availableSubcategories as subcategory (subcategory.id)}
              <option value={subcategory.id}>{subcategory.name}</option>
            {/each}
          </select>
          <Icon name="expand_more" size={20} />
        </div>
      </div>
    </div>

    <div class="field">
      <label class="field-label" for="site-url">
        <span>网站地址</span>
        <span class="field-hint">支持省略 https://</span>
      </label>
      <div class="url-input-wrap">
        <span class="url-prefix">
          <Icon name="link" size={18} />
        </span>
        <input
          id="site-url"
          class={['field-input', 'with-icon', Boolean(errors.url) && 'invalid']}
          type="text"
          placeholder="https://example.com"
          bind:value={url}
          oninput={() => {
            clearError('url');
            iconError = '';
          }}
          inputmode="url"
          autocomplete="url"
          autocapitalize="off"
          spellcheck="false"
          aria-invalid={errors.url ? 'true' : undefined}
          aria-describedby={errors.url ? 'site-url-error' : undefined}
        />
      </div>
      {#if errors.url}
        <p class="field-error" id="site-url-error">
          <Icon name="error" size={14} />
          {errors.url}
        </p>
      {/if}
    </div>

    <div class="field">
      <label class="field-label" for="site-description">
        <span>网站简介</span>
        <span class="field-count">{description.length}/120</span>
      </label>
      <textarea
        id="site-description"
        class="field-textarea"
        rows="3"
        maxlength="120"
        placeholder="用一句话介绍这个网站，它会显示在卡片上…"
        bind:value={description}
      ></textarea>
    </div>

    {#if confirmingDelete}
      <div class="delete-confirm" role="alert">
        <div class="delete-confirm-copy">
          <span class="delete-confirm-icon">
            <Icon name="delete" size={19} />
          </span>
          <div class="delete-confirm-text">
            <strong>删除这个网站？</strong>
            <span>删除后无法恢复。</span>
          </div>
        </div>
        <div class="delete-confirm-actions">
          <button
            type="button"
            class="btn btn-ghost btn-sm"
            bind:this={cancelDeleteButton}
            onclick={cancelDelete}
          >
            取消
          </button>
          <button type="button" class="btn btn-danger btn-sm" onclick={handleDelete}>
            确认删除
          </button>
        </div>
      </div>
    {:else}
      <div class="form-footer">
        {#if site}
          <button
            type="button"
            class="delete-link"
            bind:this={deleteLink}
            onclick={startDelete}
          >
            <Icon name="delete" size={17} />
            <span>删除网站</span>
          </button>
        {:else}
          <span></span>
        {/if}
        <div class="footer-actions">
          <button type="button" class="btn btn-ghost" onclick={onclose}>取消</button>
          <button type="submit" class="btn btn-primary">
            <Icon name="check" size={18} />
            <span>{site ? '保存修改' : '添加网站'}</span>
          </button>
        </div>
      </div>
    {/if}
  </form>
</Modal>

<style>
  .site-form {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .icon-editor {
    display: flex;
    align-items: flex-start;
    gap: 15px;
    padding: 14px;
    background: var(--surface-muted);
    border: 1px solid #edf0f5;
    border-radius: 18px;
  }

  .icon-preview {
    position: relative;
    display: grid;
    place-items: center;
    flex: 0 0 68px;
    width: 68px;
    height: 68px;
    overflow: hidden;
    background: #fff;
    border: 1px solid var(--outline);
    border-radius: 20px;
    box-shadow: 0 10px 22px -16px rgba(32, 33, 36, 0.3);
  }

  .icon-preview img {
    position: relative;
    z-index: 1;
    width: 42px;
    height: 42px;
    object-fit: contain;
    opacity: 0;
    transition: opacity 0.18s ease;
  }

  .icon-preview img.loaded {
    opacity: 1;
  }

  .icon-preview-fallback {
    position: absolute;
    inset: 0;
    z-index: 0;
    display: grid;
    place-items: center;
    background: color-mix(in srgb, var(--preview-accent) 12%, white);
    color: var(--preview-accent);
    transition: opacity 0.18s ease;
  }

  .icon-preview img.loaded + .icon-preview-fallback {
    opacity: 0;
  }

  .icon-tools {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }

  .icon-tools-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 2px 12px;
  }

  .icon-url-input {
    height: 42px;
    padding: 0 12px;
    font-size: 13px;
    border-radius: 11px;
  }

  .icon-actions {
    position: relative;
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
  }

  .file-input {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    opacity: 0;
    pointer-events: none;
  }

  .mini-btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 32px;
    padding: 0 10px;
    color: var(--text-secondary);
    font: 500 12.5px/1 var(--font-body);
    background: #fff;
    border: 1px solid var(--outline);
    border-radius: 10px;
    cursor: pointer;
    transition:
      color 0.18s ease,
      background-color 0.18s ease,
      border-color 0.18s ease;
  }

  .mini-btn:hover {
    color: var(--primary-ink);
    background: #f7faff;
    border-color: color-mix(in srgb, var(--primary) 28%, var(--outline));
  }

  .mini-btn.is-quiet {
    color: var(--text-tertiary);
    background: transparent;
    border-color: transparent;
  }

  .mini-btn.is-quiet:hover {
    color: var(--danger);
    background: var(--danger-soft);
    border-color: transparent;
  }

  .icon-error {
    display: flex;
    align-items: center;
    gap: 5px;
    margin: 0;
    color: var(--danger);
    font-size: 12px;
    line-height: 1.4;
  }

  .field-row {
    display: grid;
    grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.9fr) minmax(0, 0.9fr);
    align-items: start;
    gap: 12px;
  }

  .select-wrap {
    position: relative;
  }

  .select-wrap select {
    padding-right: 36px;
    appearance: none;
    cursor: pointer;
  }

  .select-wrap > :global(.icon) {
    position: absolute;
    top: 50%;
    right: 11px;
    color: var(--text-tertiary);
    pointer-events: none;
    transform: translateY(-50%);
  }

  .url-input-wrap {
    position: relative;
  }

  .url-prefix {
    position: absolute;
    top: 50%;
    left: 13px;
    z-index: 1;
    display: flex;
    color: var(--text-tertiary);
    pointer-events: none;
    transform: translateY(-50%);
  }

  .field-input.with-icon {
    padding-left: 38px;
  }

  .form-footer {
    display: flex;
    flex-wrap: wrap;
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

  .delete-link {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 36px;
    padding: 0 9px;
    margin-left: -9px;
    color: var(--text-tertiary);
    font: 500 13px/1 var(--font-body);
    white-space: nowrap;
    background: transparent;
    border: 0;
    border-radius: 10px;
    cursor: pointer;
    transition:
      color 0.18s ease,
      background-color 0.18s ease;
  }

  .delete-link:hover {
    color: var(--danger);
    background: var(--danger-soft);
  }

  .delete-confirm {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 4px;
    padding: 14px;
    background: #fff8f7;
    border: 1px solid #f8d7d3;
    border-radius: 16px;
  }

  .delete-confirm-copy {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .delete-confirm-icon {
    display: grid;
    place-items: center;
    flex: 0 0 36px;
    width: 36px;
    height: 36px;
    color: var(--danger);
    background: var(--danger-soft);
    border-radius: 11px;
  }

  .delete-confirm-text strong {
    display: block;
    color: var(--text);
    font-size: 13.5px;
    font-weight: 500;
    line-height: 1.45;
  }

  .delete-confirm-text span {
    display: block;
    margin-top: 1px;
    color: var(--text-secondary);
    font-size: 12px;
    line-height: 1.4;
  }

  .delete-confirm-actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }

  @media (max-width: 760px) {
    .field-row {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px 14px;
    }

    .field-row > .field:first-child {
      grid-column: 1 / -1;
    }
  }

  @media (max-width: 380px) {
    .field-row {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 520px) {
    .icon-editor {
      flex-direction: column;
    }

    .icon-preview {
      flex-basis: 60px;
      width: 60px;
      height: 60px;
      border-radius: 18px;
    }

    .icon-tools {
      width: 100%;
    }

  }
</style>
