<script>
  import Icon from './Icon.svelte';
  import { nav } from '../lib/store.svelte.js';

  let {
    selectedKey,
    expandedIds = [],
    onselect,
    onaddcategory,
    onaddsubcategory,
    ontogglecategory,
    onopenitemmenu,
    menuKey,
    saveFailed,
    open,
    onclose,
  } = $props();

  const counts = $derived.by(() => {
    const map = {};
    for (const site of nav.sites) {
      map[site.categoryId] = (map[site.categoryId] ?? 0) + 1;
    }
    return map;
  });

  const subCounts = $derived.by(() => {
    const map = {};
    for (const site of nav.sites) {
      if (!site.subcategoryId) continue;
      map[site.subcategoryId] = (map[site.subcategoryId] ?? 0) + 1;
    }
    return map;
  });

  const selectedSubcategoryParentId = $derived.by(() => {
    if (!selectedKey?.startsWith('subcategory:')) return '';
    const id = selectedKey.slice('subcategory:'.length);
    return nav.subcategories.find((subcategory) => subcategory.id === id)?.categoryId ?? '';
  });

  const tree = $derived.by(() =>
    nav.categories.map((category) => ({
      category,
      subcategories: nav.subcategories.filter(
        (subcategory) => subcategory.categoryId === category.id,
      ),
      expanded: expandedIds.includes(category.id),
      active: selectedKey === `category:${category.id}`,
      inPath: selectedSubcategoryParentId === category.id,
    })),
  );

  function menuIsOpen(kind, id) {
    return menuKey === `${kind}:${id}`;
  }
</script>

<aside class={['sidebar', open && 'open']} aria-label="网站分区">
  <div class="brand-row">
    <button
      type="button"
      class="brand"
      onclick={() => onselect('all')}
      aria-label="再飞行 导航，查看全部网站"
    >
      <span class="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 42 42" xmlns="http://www.w3.org/2000/svg">
          <rect width="42" height="42" rx="13" fill="#1f2328"></rect>
          <path
            d="M21 7.5c1.7 7.6 5.7 11.6 13.3 13.3-7.6 1.7-11.6 5.7-13.3 13.3-1.7-7.6-5.7-11.6-13.3-13.3 7.6-1.7 11.6-5.7 13.3-13.3Z"
            fill="#fff"
          ></path>
          <circle cx="31.5" cy="10.5" r="2.6" fill="#4285f4"></circle>
        </svg>
      </span>
      <span class="brand-name">再飞行<span class="brand-tag">导航</span></span>
    </button>
    <button
      type="button"
      class="icon-btn sidebar-close"
      onclick={onclose}
      aria-label="关闭分区栏"
    >
      <Icon name="close" size={22} />
    </button>
  </div>

  <div class="sidebar-scroll">
    <div class="sidebar-label">
      <span>我的分区</span>
      <button
        type="button"
        class="label-add"
        onclick={onaddcategory}
        aria-label="新建分区"
        title="新建分区"
      >
        <Icon name="add" size={20} />
      </button>
    </div>

    <nav class="nav-list" aria-label="网站分区">
      <div class={['nav-row', 'all', selectedKey === 'all' && 'active']}>
        <button
          type="button"
          class="nav-main"
          onclick={() => onselect('all')}
          aria-current={selectedKey === 'all' ? 'page' : undefined}
        >
          <span class="nav-icon">
            <Icon name="grid_view" size={19} filled={selectedKey === 'all'} />
          </span>
          <span class="nav-label">全部网站</span>
          <span class="nav-count">{nav.sites.length}</span>
        </button>
      </div>

      {#each tree as node (node.category.id)}
        <div
          class={['nav-row', node.active && 'active', node.inPath && 'in-path']}
          style="--accent: {node.category.color}"
        >
          <button
            type="button"
            class="nav-main"
            onclick={() => onselect(`category:${node.category.id}`)}
            aria-current={node.active ? 'page' : undefined}
          >
            <span class="nav-icon">
              <Icon name={node.category.icon} size={19} />
            </span>
            <span class="nav-label" title={node.category.name}>{node.category.name}</span>
            <span class="nav-count">{counts[node.category.id] ?? 0}</span>
          </button>
          {#if node.subcategories.length > 0}
            <button
              type="button"
              class={['nav-toggle', node.expanded && 'expanded']}
              onclick={() => ontogglecategory(node.category.id)}
              aria-label={`${node.expanded ? '收起' : '展开'}子分类：${node.category.name}`}
              aria-expanded={node.expanded}
              title={node.expanded ? '收起子分类' : '展开子分类'}
            >
              <Icon name="expand_more" size={19} />
            </button>
          {:else}
            <button
              type="button"
              class="nav-toggle add"
              onclick={() => onaddsubcategory(node.category)}
              aria-label={`为${node.category.name}添加子分类`}
              title="添加子分类"
            >
              <Icon name="add" size={18} />
            </button>
          {/if}
          <button
            type="button"
            class="nav-more"
            onclick={(event) =>
              onopenitemmenu('category', node.category, event.currentTarget)}
            aria-label={`管理分区：${node.category.name}`}
            aria-haspopup="menu"
            aria-expanded={menuIsOpen('category', node.category.id)}
          >
            <Icon name="more_vert" size={18} />
          </button>
        </div>

        {#if node.subcategories.length > 0 && node.expanded}
          <div class="subnav" role="group" aria-label={`${node.category.name}的子分类`}>
            {#each node.subcategories as subcategory (subcategory.id)}
              <div
                class={[
                  'subnav-row',
                  selectedKey === `subcategory:${subcategory.id}` && 'active',
                ]}
                style="--accent: {node.category.color}"
              >
                <button
                  type="button"
                  class="subnav-main"
                  onclick={() => onselect(`subcategory:${subcategory.id}`)}
                  aria-current={selectedKey === `subcategory:${subcategory.id}`
                    ? 'page'
                    : undefined}
                >
                  <span class="subnav-dot"></span>
                  <span class="subnav-label" title={subcategory.name}>
                    {subcategory.name}
                  </span>
                  <span class="subnav-count">{subCounts[subcategory.id] ?? 0}</span>
                </button>
                <button
                  type="button"
                  class="subnav-more"
                  onclick={(event) =>
                    onopenitemmenu('subcategory', subcategory, event.currentTarget)}
                  aria-label={`管理子分类：${subcategory.name}`}
                  aria-haspopup="menu"
                  aria-expanded={menuIsOpen('subcategory', subcategory.id)}
                >
                  <Icon name="more_horiz" size={18} />
                </button>
              </div>
            {/each}
            <button
              type="button"
              class="subnav-add"
              onclick={() => onaddsubcategory(node.category)}
              aria-label={`为${node.category.name}添加子分类`}
            >
              <Icon name="add" size={16} />
              <span>添加子分类</span>
            </button>
          </div>
        {/if}
      {/each}
    </nav>

    <button type="button" class="new-category" onclick={onaddcategory}>
      <Icon name="add" size={18} />
      <span>新建分区</span>
    </button>
  </div>

  <div class="sidebar-footer">
    <div class={['save-card', saveFailed && 'error']}>
      <span class="save-icon">
        <Icon name={saveFailed ? 'error' : 'cloud_done'} size={19} filled />
      </span>
      <span class="save-copy">
        <strong>{saveFailed ? '自动保存失败' : '已自动保存'}</strong>
        <span>{saveFailed ? '浏览器存储空间不足' : '数据仅存储在此浏览器'}</span>
      </span>
    </div>
  </div>
</aside>

<style>
  .sidebar {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 60;
    display: flex;
    flex-direction: column;
    width: 292px;
    background: #fff;
    border-right: 1px solid var(--outline);
  }

  .brand-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 26px 22px 20px 24px;
  }

  .brand {
    display: inline-flex;
    align-items: center;
    gap: 11px;
    padding: 0;
    color: var(--text);
    background: transparent;
    border: 0;
    border-radius: 14px;
    cursor: pointer;
  }

  .brand-mark {
    display: block;
    flex: 0 0 42px;
    width: 42px;
    height: 42px;
    filter: drop-shadow(0 8px 12px rgba(17, 24, 39, 0.16));
    transition: transform 0.25s cubic-bezier(0.2, 0, 0, 1);
  }

  .brand:hover .brand-mark {
    transform: rotate(-5deg) scale(1.03);
  }

  .brand-mark svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  .brand-name {
    display: inline-flex;
    align-items: center;
    gap: 9px;
    color: var(--text);
    font-family: var(--font-display);
    font-size: 22px;
    font-weight: 600;
    line-height: 1;
    letter-spacing: -0.02em;
  }

  .brand-tag {
    display: inline-flex;
    align-items: center;
    height: 20px;
    padding: 0 7px;
    color: var(--primary-ink);
    font-family: var(--font-body);
    font-size: 10.5px;
    font-weight: 500;
    line-height: 1;
    letter-spacing: 0.06em;
    background: var(--primary-soft);
    border-radius: 999px;
  }

  .sidebar-close {
    display: none;
    margin-right: -8px;
  }

  .sidebar-scroll {
    flex: 1;
    min-height: 0;
    padding: 8px 14px 18px;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-color: #d7dde6 transparent;
    scrollbar-width: thin;
  }

  .sidebar-scroll::-webkit-scrollbar {
    width: 6px;
  }

  .sidebar-scroll::-webkit-scrollbar-thumb {
    background: #d7dde6;
    border-radius: 99px;
  }

  .sidebar-label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 8px 9px 11px;
    color: var(--text-tertiary);
    font-size: 11.5px;
    font-weight: 500;
    line-height: 1;
    letter-spacing: 0.09em;
  }

  .label-add {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    color: var(--text-secondary);
    background: transparent;
    border: 0;
    border-radius: 9px;
    cursor: pointer;
    transition:
      color 0.18s ease,
      background-color 0.18s ease;
  }

  .label-add:hover {
    color: var(--primary-ink);
    background: var(--primary-soft);
  }

  .nav-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .nav-row {
    --accent: var(--primary);
    display: flex;
    align-items: center;
    border-radius: 15px;
    transition: background-color 0.18s ease;
  }

  .nav-row:hover {
    background: #f5f7fb;
  }

  .nav-row.active {
    background: color-mix(in srgb, var(--accent) 10%, white);
  }

  .nav-row.active:hover {
    background: color-mix(in srgb, var(--accent) 12%, white);
  }

  .nav-main {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 11px;
    min-width: 0;
    min-height: 50px;
    padding: 8px 2px 8px 9px;
    color: var(--text);
    font-family: inherit;
    text-align: left;
    background: transparent;
    border: 0;
    border-radius: 15px;
    cursor: pointer;
  }

  .nav-main:focus-visible {
    outline-offset: -2px;
  }

  .nav-icon {
    display: grid;
    place-items: center;
    flex: 0 0 34px;
    width: 34px;
    height: 34px;
    color: var(--accent);
    background: color-mix(in srgb, var(--accent) 10%, white);
    border-radius: 11px;
    transition:
      color 0.18s ease,
      background-color 0.18s ease,
      box-shadow 0.18s ease,
      transform 0.18s ease;
  }

  .nav-row:hover .nav-icon {
    transform: scale(1.04);
  }

  .nav-row.active .nav-icon {
    color: #fff;
    background: var(--accent);
    box-shadow: 0 6px 12px -6px color-mix(in srgb, var(--accent) 62%, transparent);
  }

  .nav-row.in-path .nav-icon {
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--accent) 32%, transparent);
  }

  .nav-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: var(--text);
    font-size: 14px;
    font-weight: 500;
    line-height: 1.35;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .nav-row.active .nav-label,
  .nav-row.in-path .nav-label {
    font-weight: 600;
  }

  .nav-count {
    flex: 0 0 auto;
    color: var(--text-tertiary);
    font-size: 12px;
    font-weight: 500;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  .nav-row.all .nav-count {
    padding-right: 10px;
  }

  .nav-row.active .nav-count,
  .nav-row.in-path .nav-count {
    color: var(--text);
    font-weight: 600;
  }

  .nav-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 26px;
    width: 26px;
    height: 28px;
    padding: 0;
    color: var(--text-tertiary);
    background: transparent;
    border: 0;
    border-radius: 9px;
    cursor: pointer;
    transition:
      color 0.18s ease,
      background-color 0.18s ease;
  }

  .nav-toggle :global(.icon) {
    transition: transform 0.2s cubic-bezier(0.2, 0, 0, 1);
  }

  .nav-toggle.expanded :global(.icon) {
    transform: rotate(180deg);
  }

  .nav-toggle.add:hover {
    color: var(--primary-ink);
    background: rgba(255, 255, 255, 0.9);
  }

  .nav-more {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 30px;
    width: 30px;
    height: 30px;
    padding: 0;
    margin-right: 6px;
    color: var(--text-tertiary);
    background: transparent;
    border: 0;
    border-radius: 9px;
    cursor: pointer;
    transition:
      color 0.18s ease,
      background-color 0.18s ease;
  }

  .nav-toggle:hover,
  .nav-more:hover,
  .nav-more[aria-expanded='true'] {
    color: var(--text);
    background: rgba(255, 255, 255, 0.78);
  }

  .subnav {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 2px 0 6px 26px;
    padding-left: 13px;
    border-left: 1.5px solid #e7ebf2;
  }

  .subnav-row {
    --accent: var(--primary);
    display: flex;
    align-items: center;
    border-radius: 11px;
    transition: background-color 0.18s ease;
  }

  .subnav-row:hover {
    background: #f5f7fb;
  }

  .subnav-row.active {
    background: color-mix(in srgb, var(--accent) 10%, white);
  }

  .subnav-row.active:hover {
    background: color-mix(in srgb, var(--accent) 12%, white);
  }

  .subnav-main {
    display: flex;
    flex: 1;
    align-items: center;
    gap: 8px;
    min-width: 0;
    height: 34px;
    padding: 0 2px 0 7px;
    color: var(--text);
    font-family: inherit;
    text-align: left;
    background: transparent;
    border: 0;
    border-radius: 11px;
    cursor: pointer;
  }

  .subnav-main:focus-visible {
    outline-offset: -2px;
  }

  .subnav-dot {
    flex: 0 0 6px;
    width: 6px;
    height: 6px;
    background: #c5ccd6;
    border-radius: 50%;
    transition:
      background-color 0.18s ease,
      box-shadow 0.18s ease;
  }

  .subnav-row.active .subnav-dot {
    background: var(--accent);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 14%, transparent);
  }

  .subnav-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-size: 13px;
    font-weight: 500;
    line-height: 1.35;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .subnav-row.active .subnav-label {
    font-weight: 600;
  }

  .subnav-count {
    flex: 0 0 auto;
    color: var(--text-tertiary);
    font-size: 11.5px;
    font-weight: 500;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  .subnav-row.active .subnav-count {
    color: var(--text);
    font-weight: 600;
  }

  .subnav-more {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 26px;
    width: 26px;
    height: 26px;
    padding: 0;
    margin-right: 3px;
    color: var(--text-tertiary);
    background: transparent;
    border: 0;
    border-radius: 8px;
    cursor: pointer;
    transition:
      color 0.18s ease,
      background-color 0.18s ease;
  }

  .subnav-more:hover,
  .subnav-more[aria-expanded='true'] {
    color: var(--text);
    background: rgba(255, 255, 255, 0.82);
  }

  .subnav-add {
    display: flex;
    align-items: center;
    gap: 4px;
    height: 32px;
    padding: 0 7px;
    margin-top: 1px;
    color: var(--text-tertiary);
    font: 500 12.5px/1 var(--font-body);
    text-align: left;
    background: transparent;
    border: 0;
    border-radius: 9px;
    cursor: pointer;
    transition:
      color 0.18s ease,
      background-color 0.18s ease;
  }

  .subnav-add:hover {
    color: var(--primary-ink);
    background: #f6f9ff;
  }

  .new-category {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    width: 100%;
    height: 42px;
    margin-top: 12px;
    color: var(--text-secondary);
    font: 500 13px/1 var(--font-body);
    background: transparent;
    border: 1px dashed #d5dbe5;
    border-radius: 14px;
    cursor: pointer;
    transition:
      color 0.18s ease,
      background-color 0.18s ease,
      border-color 0.18s ease;
  }

  .new-category:hover {
    color: var(--primary-ink);
    background: #f6f9ff;
    border-color: color-mix(in srgb, var(--primary) 42%, #d5dbe5);
  }

  .sidebar-footer {
    padding: 14px 18px 20px;
    border-top: 1px solid var(--outline);
  }

  .save-card {
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 11px 12px;
    background: #f7f9fc;
    border: 1px solid #edf0f5;
    border-radius: 16px;
    transition:
      background-color 0.2s ease,
      border-color 0.2s ease;
  }

  .save-icon {
    display: grid;
    place-items: center;
    flex: 0 0 34px;
    width: 34px;
    height: 34px;
    color: var(--success);
    background: #e6f4ea;
    border-radius: 11px;
  }

  .save-copy {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }

  .save-copy strong {
    color: var(--text);
    font-size: 12.5px;
    font-weight: 500;
    line-height: 1.2;
  }

  .save-copy span {
    color: var(--text-tertiary);
    font-size: 11.5px;
    line-height: 1.3;
  }

  .save-card.error {
    background: #fff8f7;
    border-color: #f8d7d3;
  }

  .save-card.error .save-icon {
    color: var(--danger);
    background: var(--danger-soft);
  }

  .save-card.error .save-copy strong {
    color: var(--danger);
  }

  @media (max-width: 1024px) {
    .sidebar {
      width: min(316px, 88vw);
      visibility: hidden;
      box-shadow: none;
      transform: translateX(-104%);
      transition:
        transform 0.32s cubic-bezier(0.2, 0, 0, 1),
        visibility 0.32s;
    }

    .sidebar.open {
      visibility: visible;
      box-shadow: 24px 0 64px -28px rgba(15, 23, 42, 0.42);
      transform: translateX(0);
    }

    .sidebar-close {
      display: inline-flex;
    }
  }
</style>
