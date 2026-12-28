<script>
  import { tick } from 'svelte';
  import CategoryDialog from './components/CategoryDialog.svelte';
  import ConfirmDialog from './components/ConfirmDialog.svelte';
  import Icon from './components/Icon.svelte';
  import ItemMenu from './components/ItemMenu.svelte';
  import Sidebar from './components/Sidebar.svelte';
  import SiteCard from './components/SiteCard.svelte';
  import SiteDialog from './components/SiteDialog.svelte';
  import SubcategoryDialog from './components/SubcategoryDialog.svelte';
  import {
    addCategory,
    addSite,
    addSubcategory,
    deleteCategory,
    deleteSite,
    deleteSubcategory,
    moveCategory,
    moveSubcategory,
    nav,
    STORAGE_KEY,
    updateCategory,
    updateSite,
    updateSubcategory,
  } from './lib/store.svelte.js';

  let selection = $state('all');
  let expandedIds = $state([]);
  let query = $state('');
  let sidebarOpen = $state(false);
  let searchInput = $state(null);
  let itemMenu = $state.raw(null);
  let siteDialog = $state(null);
  let categoryDialog = $state(null);
  let subcategoryDialog = $state(null);
  let confirmDialog = $state(null);
  let toast = $state(null);
  let saveFailed = $state(false);
  let toastTimer;

  const now = new Date();
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shortcutLabel = navigator.userAgent.includes('Mac') ? '⌘ K' : 'Ctrl K';
  const dateLabel = new Intl.DateTimeFormat('zh-CN', {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  })
    .format(now)
    .replace('星期', ' · 星期');

  function getGreeting(hour) {
    if (hour < 5) return '夜深了，慢慢逛一会儿';
    if (hour < 11) return '早上好，发现值得收藏的网站';
    if (hour < 14) return '中午好，给午后找点灵感';
    if (hour < 18) return '下午好，发现值得收藏的网站';
    return '晚上好，发现值得收藏的网站';
  }

  const greeting = getGreeting(now.getHours());

  $effect(() => {
    const payload = JSON.stringify({
      categories: nav.categories,
      subcategories: nav.subcategories,
      sites: nav.sites,
    });
    try {
      window.localStorage.setItem(STORAGE_KEY, payload);
      saveFailed = false;
    } catch {
      saveFailed = true;
    }
  });

  $effect(() => () => clearTimeout(toastTimer));

  const normalizedQuery = $derived(query.trim().toLocaleLowerCase('zh-CN'));
  const isSearching = $derived(Boolean(normalizedQuery));
  const totalSites = $derived(nav.sites.length);
  const selectionType = $derived(
    selection === 'all' ? 'all' : selection.slice(0, selection.indexOf(':')),
  );
  const selectionId = $derived(
    selection === 'all' ? '' : selection.slice(selection.indexOf(':') + 1),
  );
  const activeSubcategory = $derived(
    selectionType === 'subcategory'
      ? (nav.subcategories.find((subcategory) => subcategory.id === selectionId) ?? null)
      : null,
  );
  const activeCategory = $derived.by(() => {
    if (selectionType === 'category') {
      return nav.categories.find((category) => category.id === selectionId) ?? null;
    }
    if (activeSubcategory) {
      return (
        nav.categories.find((category) => category.id === activeSubcategory.categoryId) ??
        null
      );
    }
    return null;
  });
  const isSubcategoryView = $derived(
    !isSearching &&
      selectionType === 'subcategory' &&
      Boolean(activeSubcategory) &&
      Boolean(activeCategory),
  );
  const subcategorySites = $derived(
    activeSubcategory
      ? nav.sites.filter((site) => site.subcategoryId === activeSubcategory.id)
      : [],
  );
  const subcategoryMap = $derived(
    new Map(nav.subcategories.map((subcategory) => [subcategory.id, subcategory])),
  );

  function siteMatchesQuery(site, category, subcategory) {
    if (!isSearching) return true;
    return [site.name, site.description, site.url, category?.name, subcategory?.name].some(
      (field) =>
        String(field ?? '')
          .toLocaleLowerCase('zh-CN')
          .includes(normalizedQuery),
    );
  }

  const categoryTrees = $derived.by(() => {
    let categories = nav.categories;
    if (!isSearching) {
      if (isSubcategoryView) categories = [];
      else if (activeCategory) categories = [activeCategory];
    }
    const trees = categories.map((category) => {
      const subcategories = nav.subcategories.filter(
        (subcategory) => subcategory.categoryId === category.id,
      );
      const allSites = nav.sites.filter((site) => site.categoryId === category.id);
      const shownSites = allSites.filter((site) =>
        siteMatchesQuery(site, category, subcategoryMap.get(site.subcategoryId)),
      );
      const subgroups = subcategories
        .map((subcategory) => ({
          subcategory,
          sites: shownSites.filter((site) => site.subcategoryId === subcategory.id),
        }))
        .filter((group) => !isSearching || group.sites.length > 0);
      const directSites = shownSites.filter((site) => !site.subcategoryId);
      if (directSites.length > 0) {
        subgroups.push({ subcategory: null, sites: directSites });
      }
      return {
        category,
        subcategories,
        allSites,
        shownSites,
        totalCount: isSearching ? shownSites.length : allSites.length,
        subgroups,
        hasSubcategories: subcategories.length > 0,
      };
    });
    return isSearching ? trees.filter((tree) => tree.shownSites.length > 0) : trees;
  });

  const searchResultCount = $derived(
    categoryTrees.reduce((total, tree) => total + tree.shownSites.length, 0),
  );
  const sidebarSelectedKey = $derived(isSearching ? '' : selection);

  const hero = $derived.by(() => {
    if (isSearching) {
      return {
        eyebrow: '全站搜索',
        title: '搜索结果',
        subtitle: searchResultCount
          ? `找到 ${searchResultCount} 个与「${query.trim()}」相关的网站。`
          : `没有找到与「${query.trim()}」相关的网站，换个关键词试试。`,
        icon: 'search',
        accent: '#1a73e8',
      };
    }
    if (isSubcategoryView && activeCategory && activeSubcategory) {
      const count = subcategorySites.length;
      return {
        eyebrow: `子分类 · ${activeCategory.name}`,
        title: activeSubcategory.name,
        subtitle:
          count > 0
            ? `属于「${activeCategory.name}」，共 ${count} 个网站。点击卡片即可访问。`
            : `属于「${activeCategory.name}」，还没有网站，添加第一个收藏吧。`,
        icon: activeCategory.icon,
        accent: activeCategory.color,
      };
    }
    if (activeCategory) {
      const count = nav.sites.filter((site) => site.categoryId === activeCategory.id).length;
      const childCount = nav.subcategories.filter(
        (subcategory) => subcategory.categoryId === activeCategory.id,
      ).length;
      let subtitle = '这里还没有网站，添加第一个收藏，让这个分区热闹起来。';
      if (count > 0 && childCount > 0) {
        subtitle = `这里收藏了 ${count} 个网站，设有 ${childCount} 个子分类。点击卡片即可访问，或随时添加新的收藏。`;
      } else if (count > 0) {
        subtitle = `这里收藏了 ${count} 个网站，点击卡片即可访问，或随时添加新的收藏。`;
      }
      return {
        eyebrow: '分区浏览',
        title: activeCategory.name,
        subtitle,
        icon: activeCategory.icon,
        accent: activeCategory.color,
      };
    }
    const childCount = nav.subcategories.length;
    return {
      eyebrow: dateLabel,
      title: greeting,
      subtitle:
        childCount > 0
          ? `共 ${totalSites} 个网站，收在 ${nav.categories.length} 个分区、${childCount} 个子分类里。把常用与喜欢的，都放在顺手的位置。`
          : `共 ${totalSites} 个网站，收在 ${nav.categories.length} 个分区里。把常用与喜欢的，都放在顺手的位置。`,
      icon: 'auto_awesome',
      accent: '#1a73e8',
    };
  });

  const menuItem = $derived.by(() => {
    if (!itemMenu) return null;
    if (itemMenu.kind === 'category') {
      return nav.categories.find((category) => category.id === itemMenu.id) ?? null;
    }
    return nav.subcategories.find((subcategory) => subcategory.id === itemMenu.id) ?? null;
  });
  const menuSiblings = $derived.by(() => {
    if (!menuItem) return [];
    if (itemMenu.kind === 'category') return nav.categories;
    return nav.subcategories.filter(
      (subcategory) => subcategory.categoryId === menuItem.categoryId,
    );
  });
  const menuIndex = $derived(
    menuSiblings.findIndex((item) => item.id === menuItem?.id),
  );
  const menuKind = $derived(itemMenu?.kind ?? 'category');

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }

  function showToast(message) {
    toast = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast = null;
    }, 2800);
  }

  function focusSearch() {
    searchInput?.focus();
    searchInput?.select();
  }

  function expandCategory(categoryId) {
    if (!categoryId || expandedIds.includes(categoryId)) return false;
    expandedIds = [...expandedIds, categoryId];
    return true;
  }

  function handleToggleCategory(categoryId) {
    expandedIds = expandedIds.includes(categoryId)
      ? expandedIds.filter((id) => id !== categoryId)
      : [...expandedIds, categoryId];
  }

  function handleSelect(key) {
    selection = key;
    query = '';
    itemMenu = null;
    if (key.startsWith('category:')) {
      expandCategory(key.slice('category:'.length));
    }
    if (key.startsWith('subcategory:')) {
      const subcategory = nav.subcategories.find(
        (item) => item.id === key.slice('subcategory:'.length),
      );
      if (subcategory) expandCategory(subcategory.categoryId);
    }
    sidebarOpen = false;
    scrollToTop();
  }

  function openSiteDialog(site = null, categoryId = null, subcategoryId = null) {
    itemMenu = null;
    let nextCategoryId = categoryId;
    let nextSubcategoryId = subcategoryId;
    if (!nextCategoryId) {
      if (!isSearching && activeCategory) {
        nextCategoryId = activeCategory.id;
        nextSubcategoryId =
          !isSearching && isSubcategoryView && activeSubcategory ? activeSubcategory.id : '';
      } else {
        nextCategoryId = nav.categories[0]?.id ?? '';
      }
    }
    if (!nextSubcategoryId) nextSubcategoryId = '';
    if (
      !nav.subcategories.some(
        (subcategory) =>
          subcategory.id === nextSubcategoryId && subcategory.categoryId === nextCategoryId,
      )
    ) {
      nextSubcategoryId = '';
    }
    siteDialog = { site, categoryId: nextCategoryId, subcategoryId: nextSubcategoryId };
  }

  function handleSaveSite(payload) {
    const current = siteDialog;
    if (!current) return;
    if (current.site) {
      updateSite(current.site.id, payload);
      siteDialog = null;
      showToast(`已更新「${payload.name}」`);
      return;
    }
    addSite(payload);
    siteDialog = null;
    let nextSelection = selection;
    let needsSwitch = isSearching;
    if (isSearching) {
      nextSelection = `category:${payload.categoryId}`;
    } else if (selectionType === 'category') {
      if (selectionId !== payload.categoryId) {
        nextSelection = `category:${payload.categoryId}`;
        needsSwitch = true;
      }
    } else if (selectionType === 'subcategory') {
      if (selectionId !== payload.subcategoryId) {
        nextSelection = `category:${payload.categoryId}`;
        needsSwitch = true;
      }
    }
    if (needsSwitch) {
      query = '';
      selection = nextSelection;
      expandCategory(payload.categoryId);
      scrollToTop();
    }
    showToast(`已添加「${payload.name}」`);
  }

  function handleDeleteSite(site) {
    deleteSite(site.id);
    siteDialog = null;
    showToast(`已删除「${site.name}」`);
  }

  function openCategoryDialog(category = null) {
    itemMenu = null;
    categoryDialog = { category };
  }

  function handleSaveCategory(payload) {
    const editing = categoryDialog?.category ?? null;
    if (editing) {
      updateCategory(editing.id, payload);
      categoryDialog = null;
      showToast(`已更新分区「${payload.name}」`);
      return;
    }
    const category = addCategory(payload);
    categoryDialog = null;
    selection = `category:${category.id}`;
    query = '';
    sidebarOpen = false;
    scrollToTop();
    showToast(`已新建分区「${payload.name}」`);
  }

  function openSubcategoryDialog(category, subcategory = null) {
    itemMenu = null;
    if (!category) return;
    subcategoryDialog = { category, subcategory };
  }

  function handleSaveSubcategory(payload) {
    const current = subcategoryDialog;
    if (!current) return;
    if (current.subcategory) {
      updateSubcategory(current.subcategory.id, payload);
      subcategoryDialog = null;
      showToast(`已更新子分类「${payload.name}」`);
      return;
    }
    const subcategory = addSubcategory({
      categoryId: current.category.id,
      name: payload.name,
    });
    subcategoryDialog = null;
    expandCategory(current.category.id);
    selection = `subcategory:${subcategory.id}`;
    query = '';
    sidebarOpen = false;
    scrollToTop();
    showToast(`已新建子分类「${payload.name}」`);
  }

  function openItemMenu(kind, item, trigger) {
    const rect = trigger.getBoundingClientRect();
    const menuWidth = 188;
    const menuHeight = kind === 'category' ? 214 : 178;
    let top;
    let left;
    if (window.innerWidth > 1024) {
      top = Math.max(12, Math.min(rect.top - 8, window.innerHeight - menuHeight - 12));
      left = 304;
    } else {
      const openUp = rect.bottom + 8 + menuHeight > window.innerHeight - 12;
      top = openUp ? Math.max(12, rect.top - menuHeight - 6) : rect.bottom + 6;
      left = Math.max(
        12,
        Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12),
      );
    }
    itemMenu = { kind, id: item.id, trigger, top, left };
  }

  function closeItemMenu(restoreFocus = false) {
    const trigger = itemMenu?.trigger;
    itemMenu = null;
    if (restoreFocus && trigger?.isConnected) trigger.focus();
  }

  function focusMenuTrigger() {
    const trigger = itemMenu?.trigger;
    itemMenu = null;
    if (trigger?.isConnected) trigger.focus();
  }

  function handleMenuAddChild(category) {
    focusMenuTrigger();
    openSubcategoryDialog(category);
  }

  function handleMenuEdit(kind, item) {
    focusMenuTrigger();
    if (kind === 'category') {
      categoryDialog = { category: item };
      return;
    }
    const category = nav.categories.find(
      (itemCategory) => itemCategory.id === item.categoryId,
    );
    if (category) subcategoryDialog = { category, subcategory: item };
  }

  async function handleMenuMove(kind, item, direction) {
    const trigger = itemMenu?.trigger;
    itemMenu = null;
    const moved =
      kind === 'category'
        ? moveCategory(item.id, direction)
        : moveSubcategory(item.id, direction);
    if (!moved) return;
    await tick();
    if (trigger?.isConnected) trigger.focus();
  }

  function requestDeleteCategory(category) {
    focusMenuTrigger();
    if (nav.categories.length <= 1) {
      showToast('至少需要保留一个分区');
      return;
    }
    const siteCount = nav.sites.filter((site) => site.categoryId === category.id).length;
    const childCount = nav.subcategories.filter(
      (subcategory) => subcategory.categoryId === category.id,
    ).length;
    let message = '这个分区将被永久删除，且无法恢复。';
    if (siteCount > 0 && childCount > 0) {
      message = `分区里的 ${siteCount} 个网站和 ${childCount} 个子分类也会一并删除，且无法恢复。`;
    } else if (siteCount > 0) {
      message = `分区里的 ${siteCount} 个网站也会一并删除，且无法恢复。`;
    } else if (childCount > 0) {
      message = `分区里的 ${childCount} 个子分类也会一并删除，且无法恢复。`;
    }
    confirmDialog = {
      kind: 'category',
      id: category.id,
      title: '删除分区',
      heading: `确定删除「${category.name}」吗？`,
      message,
      confirmLabel: '删除分区',
    };
  }

  function requestDeleteSubcategory(subcategory) {
    focusMenuTrigger();
    const category = nav.categories.find((item) => item.id === subcategory.categoryId);
    if (!category) return;
    const siteCount = nav.sites.filter(
      (site) => site.subcategoryId === subcategory.id,
    ).length;
    const message =
      siteCount > 0
        ? `子分类将被删除，其中的 ${siteCount} 个网站会移到「${category.name}」下，不会被删除。`
        : '这个子分类将被删除，且无法恢复。';
    confirmDialog = {
      kind: 'subcategory',
      id: subcategory.id,
      title: '删除子分类',
      heading: `确定删除「${subcategory.name}」吗？`,
      message,
      confirmLabel: '删除子分类',
    };
  }

  function handleMenuDelete(kind, item) {
    if (kind === 'category') requestDeleteCategory(item);
    else requestDeleteSubcategory(item);
  }

  function handleConfirmDelete() {
    if (!confirmDialog) return;
    const current = confirmDialog;
    confirmDialog = null;
    if (current.kind === 'category') {
      const category = nav.categories.find((item) => item.id === current.id);
      if (!category) return;
      const selectionInCategory =
        selection === `category:${category.id}` ||
        (selectionType === 'subcategory' && activeCategory?.id === category.id);
      const removed = deleteCategory(category.id);
      if (!removed) {
        showToast('至少需要保留一个分区');
        return;
      }
      expandedIds = expandedIds.filter((id) => id !== category.id);
      if (selectionInCategory) selection = 'all';
      showToast(`已删除分区「${category.name}」`);
      return;
    }
    const subcategory = nav.subcategories.find((item) => item.id === current.id);
    if (!subcategory) return;
    const category = nav.categories.find((item) => item.id === subcategory.categoryId);
    const wasSelected = selection === `subcategory:${subcategory.id}`;
    deleteSubcategory(subcategory.id);
    if (wasSelected) {
      selection = category ? `category:${category.id}` : 'all';
      if (category) expandCategory(category.id);
    }
    showToast(`已删除子分类「${subcategory.name}」`);
  }

  function isEditableTarget(target) {
    return (
      target instanceof HTMLElement &&
      (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
    );
  }

  function handleGlobalKeydown(event) {
    if (event.defaultPrevented || event.isComposing) return;
    if (siteDialog || categoryDialog || subcategoryDialog || confirmDialog) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      focusSearch();
      return;
    }
    if (event.key === 'Escape') {
      if (itemMenu) {
        closeItemMenu(true);
        return;
      }
      if (sidebarOpen) sidebarOpen = false;
      return;
    }
    if (isEditableTarget(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '/') {
      event.preventDefault();
      focusSearch();
      return;
    }
    if (event.key.toLowerCase() === 'n') {
      event.preventDefault();
      openSiteDialog();
    }
  }

  function handleWindowResize() {
    if (itemMenu) closeItemMenu(false);
    if (window.innerWidth > 1024 && sidebarOpen) sidebarOpen = false;
  }

  function handleWindowScroll() {
    if (itemMenu) closeItemMenu(false);
  }
</script>

<svelte:window
  onkeydown={handleGlobalKeydown}
  onresize={handleWindowResize}
  onscroll={handleWindowScroll}
/>

<div class="app-shell">
  <a class="skip-link" href="#main-content">跳到主要内容</a>

  <Sidebar
    selectedKey={sidebarSelectedKey}
    {expandedIds}
    onselect={handleSelect}
    onaddcategory={() => openCategoryDialog()}
    onaddsubcategory={openSubcategoryDialog}
    ontogglecategory={handleToggleCategory}
    onopenitemmenu={openItemMenu}
    menuKey={itemMenu ? `${itemMenu.kind}:${itemMenu.id}` : ''}
    {saveFailed}
    open={sidebarOpen}
    onclose={() => (sidebarOpen = false)}
  />

  {#if sidebarOpen}
    <button
      type="button"
      class="sidebar-scrim"
      tabindex="-1"
      aria-label="关闭分区栏"
      onclick={() => (sidebarOpen = false)}
    ></button>
  {/if}

  <main id="main-content" class="main" inert={sidebarOpen} tabindex="-1">
    <header class="topbar">
      <div class="topbar-inner">
        <button
          type="button"
          class="icon-btn mobile-menu"
          onclick={() => (sidebarOpen = true)}
          aria-label="打开分区栏"
        >
          <Icon name="menu" size={23} />
        </button>

        <div class="search-field" role="search">
          <span class="search-icon">
            <Icon name="search" size={20} />
          </span>
          <input
            bind:this={searchInput}
            bind:value={query}
            type="search"
            placeholder="搜索网站、简介或分类…"
            aria-label="搜索网站"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            enterkeyhint="search"
          />
          {#if query}
            <button
              type="button"
              class="search-clear"
              onclick={() => {
                query = '';
                searchInput?.focus();
              }}
              aria-label="清空搜索"
            >
              <Icon name="close" size={17} />
            </button>
          {:else}
            <kbd class="search-kbd" aria-hidden="true">{shortcutLabel}</kbd>
          {/if}
        </div>

        <div class="top-actions">
          <button
            type="button"
            class="btn btn-primary top-add"
            onclick={() => openSiteDialog()}
            title="添加网站（N）"
            aria-label="添加网站"
          >
            <Icon name="add" size={20} />
            <span class="top-add-label">添加网站</span>
          </button>
        </div>
      </div>
    </header>

    <div class="page">
      <section class="hero" style="--hero-accent: {hero.accent}" aria-label="页面概览">
        <div class="hero-copy">
          <p class="hero-eyebrow">
            <span class="eyebrow-dot"></span>
            {hero.eyebrow}
          </p>
          <h1>{hero.title}</h1>
          <p class="hero-subtitle">{hero.subtitle}</p>
        </div>
        <div class="hero-art" aria-hidden="true">
          <span class="art-orbit"></span>
          <span class="art-orb">
            <span class="art-orb-inner">
              <Icon name={hero.icon} size={56} />
            </span>
          </span>
          <span class="art-chip chip-one">
            <Icon name="palette" size={21} />
          </span>
          <span class="art-chip chip-two">
            <Icon name="lightbulb" size={20} />
          </span>
          <span class="art-spark">
            <Icon name="auto_awesome" size={22} filled />
          </span>
        </div>
      </section>

      {#if isSearching && !categoryTrees.length}
        <section class="empty-panel" aria-live="polite">
          <span class="empty-art">
            <Icon name="search_off" size={34} />
          </span>
          <h2>没有找到匹配的网站</h2>
          <p>没有与「{query.trim()}」相关的收藏。换个关键词，或者把它添加进来。</p>
          <div class="empty-actions">
            <button type="button" class="btn btn-primary" onclick={() => openSiteDialog()}>
              <Icon name="add" size={18} />
              <span>添加网站</span>
            </button>
            <button
              type="button"
              class="btn btn-ghost"
              onclick={() => {
                query = '';
                searchInput?.focus();
              }}
            >
              清空搜索
            </button>
          </div>
        </section>
      {:else if isSubcategoryView && subcategorySites.length === 0}
        <section class="empty-panel" aria-live="polite">
          <span class="empty-art" style="--empty-accent: {activeCategory.color}">
            <Icon name={activeCategory.icon} size={34} />
          </span>
          <h2>「{activeSubcategory.name}」还空着</h2>
          <p>这是「{activeCategory.name}」下的子分类。添加第一个网站，让它不再空着。</p>
          <div class="empty-actions">
            <button
              type="button"
              class="btn btn-primary"
              onclick={() =>
                openSiteDialog(null, activeCategory.id, activeSubcategory.id)}
            >
              <Icon name="add" size={18} />
              <span>添加网站</span>
            </button>
          </div>
        </section>
      {:else if activeCategory &&
        !isSearching &&
        !isSubcategoryView &&
        categoryTrees[0]?.totalCount === 0}
        <section class="empty-panel" aria-live="polite">
          <span class="empty-art" style="--empty-accent: {activeCategory.color}">
            <Icon name={activeCategory.icon} size={34} />
          </span>
          <h2>「{activeCategory.name}」还空着</h2>
          <p>添加第一个网站，把这里变成你的灵感角落。之后随时可以编辑图标、文本和简介。</p>
          <div class="empty-actions">
            <button
              type="button"
              class="btn btn-primary"
              onclick={() => openSiteDialog(null, activeCategory.id)}
            >
              <Icon name="add" size={18} />
              <span>添加网站</span>
            </button>
          </div>
        </section>
      {:else if isSubcategoryView && activeCategory && activeSubcategory}
        <section
          class="site-section"
          aria-labelledby={`subcategory-title-${activeSubcategory.id}`}
        >
          <header class="section-head">
            <div class="section-heading">
              <span class="section-icon" style="--accent: {activeCategory.color}">
                <Icon name={activeCategory.icon} size={21} />
              </span>
              <div class="section-copy">
                <h2 id={`subcategory-title-${activeSubcategory.id}`}>
                  {activeSubcategory.name}
                </h2>
                <span>{activeCategory.name} · {subcategorySites.length} 个网站</span>
              </div>
            </div>
            <button
              type="button"
              class="btn btn-ghost btn-sm section-add"
              onclick={() =>
                openSiteDialog(null, activeCategory.id, activeSubcategory.id)}
              aria-label={`向${activeSubcategory.name}添加网站`}
            >
              <Icon name="add" size={18} />
              <span>添加</span>
            </button>
          </header>
          <div class="site-grid">
            {#each subcategorySites as site (site.id)}
              <SiteCard
                {site}
                category={activeCategory}
                onedit={(item) => openSiteDialog(item)}
              />
            {/each}
          </div>
        </section>
      {:else}
        {#each categoryTrees as tree (tree.category.id)}
          <section
            class="site-section"
            aria-labelledby={`category-title-${tree.category.id}`}
          >
            <header class="section-head">
              <div class="section-heading">
                <span class="section-icon" style="--accent: {tree.category.color}">
                  <Icon name={tree.category.icon} size={21} />
                </span>
                <div class="section-copy">
                  <h2 id={`category-title-${tree.category.id}`}>{tree.category.name}</h2>
                  <span>{tree.totalCount} 个网站</span>
                </div>
              </div>
              {#if !tree.hasSubcategories}
                <button
                  type="button"
                  class="btn btn-ghost btn-sm section-add"
                  onclick={() => openSiteDialog(null, tree.category.id)}
                  aria-label={`向${tree.category.name}添加网站`}
                >
                  <Icon name="add" size={18} />
                  <span>添加</span>
                </button>
              {/if}
            </header>

            {#if tree.totalCount === 0}
              <div class="empty-inline">
                <div class="empty-inline-copy">
                  <span class="empty-inline-icon">
                    <Icon name="bookmark_add" size={22} />
                  </span>
                  <div>
                    <strong>这个分区还没有网站</strong>
                    <span>添加一个喜欢的网站，让收藏从这里开始。</span>
                  </div>
                </div>
                <button
                  type="button"
                  class="btn btn-tonal btn-sm"
                  onclick={() => openSiteDialog(null, tree.category.id)}
                >
                  <Icon name="add" size={17} />
                  <span>添加第一个</span>
                </button>
              </div>
            {:else if !tree.hasSubcategories}
              <div class="site-grid">
                {#each tree.shownSites as site (site.id)}
                  <SiteCard
                    {site}
                    category={tree.category}
                    onedit={(item) => openSiteDialog(item)}
                  />
                {/each}
              </div>
            {:else}
              <div class="subgroups">
                {#each tree.subgroups as group (group.subcategory?.id ?? 'direct')}
                  <div class="subgroup">
                    <div class="subgroup-head">
                      <div class="subgroup-title">
                        <span
                          class="subgroup-mark"
                          style="--accent: {tree.category.color}"
                        ></span>
                        <h3>{group.subcategory?.name ?? '其他网站'}</h3>
                        <span class="subgroup-count">{group.sites.length}</span>
                      </div>
                      {#if group.subcategory && !isSearching}
                        <button
                          type="button"
                          class="btn btn-ghost btn-sm subgroup-add"
                          onclick={() =>
                            openSiteDialog(
                              null,
                              tree.category.id,
                              group.subcategory.id,
                            )}
                          aria-label={`向${group.subcategory.name}添加网站`}
                        >
                          <Icon name="add" size={17} />
                          <span>添加</span>
                        </button>
                      {/if}
                    </div>
                    {#if group.sites.length}
                      <div class="site-grid">
                        {#each group.sites as site (site.id)}
                          <SiteCard
                            {site}
                            category={tree.category}
                            headingLevel={4}
                            onedit={(item) => openSiteDialog(item)}
                          />
                        {/each}
                      </div>
                    {:else}
                      <div class="empty-inline compact">
                        <div class="empty-inline-copy">
                          <span class="empty-inline-icon">
                            <Icon name="bookmark_add" size={20} />
                          </span>
                          <div>
                            <strong>这个子分类还没有网站</strong>
                            <span>
                              添加一个网站，把「{group.subcategory?.name}」填满。
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          class="btn btn-tonal btn-sm"
                          onclick={() =>
                            openSiteDialog(
                              null,
                              tree.category.id,
                              group.subcategory?.id,
                            )}
                        >
                          <Icon name="add" size={17} />
                          <span>添加网站</span>
                        </button>
                      </div>
                    {/if}
                  </div>
                {/each}
              </div>
            {/if}
          </section>
        {/each}
      {/if}

      <footer class="page-footer">
        <span>把喜欢的一切，放在顺手的地方。</span>
        <span>再飞行 · 本地导航站</span>
      </footer>
    </div>
  </main>

  {#if itemMenu && menuItem}
    <ItemMenu
      name={menuItem.name}
      kindLabel={menuKind === 'subcategory' ? '子分类' : '分区'}
      index={menuIndex}
      total={menuSiblings.length}
      top={itemMenu.top}
      left={itemMenu.left}
      deleteDisabled={menuKind === 'category' && nav.categories.length <= 1}
      onaddchild={menuKind === 'category' ? () => handleMenuAddChild(menuItem) : null}
      onedit={() => handleMenuEdit(menuKind, menuItem)}
      onmove={(direction) => handleMenuMove(menuKind, menuItem, direction)}
      ondelete={() => handleMenuDelete(menuKind, menuItem)}
      onclose={closeItemMenu}
    />
  {/if}

  {#if siteDialog}
    <SiteDialog
      site={siteDialog.site}
      categories={nav.categories}
      subcategories={nav.subcategories}
      defaultCategoryId={siteDialog.categoryId}
      defaultSubcategoryId={siteDialog.subcategoryId}
      onsave={handleSaveSite}
      ondelete={handleDeleteSite}
      onclose={() => (siteDialog = null)}
    />
  {/if}

  {#if categoryDialog}
    <CategoryDialog
      category={categoryDialog.category}
      categories={nav.categories}
      onsave={handleSaveCategory}
      onclose={() => (categoryDialog = null)}
    />
  {/if}

  {#if subcategoryDialog}
    <SubcategoryDialog
      category={subcategoryDialog.category}
      subcategory={subcategoryDialog.subcategory}
      siblings={nav.subcategories.filter(
        (subcategory) => subcategory.categoryId === subcategoryDialog.category.id,
      )}
      onsave={handleSaveSubcategory}
      onclose={() => (subcategoryDialog = null)}
    />
  {/if}

  {#if confirmDialog}
    <ConfirmDialog
      title={confirmDialog.title}
      heading={confirmDialog.heading}
      message={confirmDialog.message}
      confirmLabel={confirmDialog.confirmLabel}
      onconfirm={handleConfirmDelete}
      onclose={() => (confirmDialog = null)}
    />
  {/if}

  {#if toast}
    <div class="toast-region" role="region" aria-label="操作通知">
      <div class="toast" role="status">
        <Icon name="check_circle" size={18} filled />
        <span>{toast}</span>
      </div>
    </div>
  {/if}
</div>

<style>
  .app-shell {
    min-height: 100vh;
  }

  .skip-link {
    position: fixed;
    top: 12px;
    left: 12px;
    z-index: 140;
    display: inline-flex;
    align-items: center;
    height: 44px;
    padding: 0 18px;
    color: #fff;
    font-size: 14px;
    font-weight: 500;
    text-decoration: none;
    background: #202124;
    border-radius: 12px;
    box-shadow: 0 15px 30px -14px rgba(0, 0, 0, 0.45);
    transform: translateY(-160%);
    transition: transform 0.18s ease;
  }

  .skip-link:focus {
    transform: translateY(0);
  }

  .main {
    min-height: 100vh;
    margin-left: 292px;
    background:
      radial-gradient(900px 440px at 100% -8%, rgba(66, 133, 244, 0.11), transparent 64%),
      radial-gradient(620px 360px at 82% 0%, rgba(234, 67, 53, 0.045), transparent 72%),
      var(--bg);
  }

  .main:focus {
    outline: none;
  }

  .topbar {
    position: sticky;
    top: 0;
    z-index: 30;
    padding: 18px 44px 8px;
    background: color-mix(in srgb, var(--bg) 84%, transparent);
    backdrop-filter: blur(18px) saturate(1.35);
    -webkit-backdrop-filter: blur(18px) saturate(1.35);
  }

  .topbar-inner {
    display: flex;
    align-items: center;
    gap: 14px;
    max-width: 1192px;
    margin: 0 auto;
  }

  .mobile-menu {
    display: none;
    flex-basis: 44px;
    width: 44px;
    height: 44px;
    color: var(--text);
    background: #fff;
    border: 1px solid var(--outline);
    box-shadow: var(--shadow-card);
  }

  .mobile-menu:hover {
    background: #fff;
  }

  .search-field {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: 10px;
    max-width: 560px;
    height: 48px;
    padding: 0 13px 0 15px;
    background: #fff;
    border: 1px solid var(--outline);
    border-radius: 999px;
    box-shadow: var(--shadow-card);
    transition:
      border-color 0.2s ease,
      box-shadow 0.2s ease;
  }

  .search-field:focus-within {
    border-color: var(--primary);
    box-shadow:
      0 0 0 4px rgba(26, 115, 232, 0.12),
      0 4px 12px -8px rgba(26, 115, 232, 0.25);
  }

  .search-icon {
    display: flex;
    color: var(--text-tertiary);
  }

  .search-field input {
    flex: 1;
    min-width: 0;
    height: 100%;
    padding: 0;
    color: var(--text);
    font: 400 14px/1.4 var(--font-body);
    background: transparent;
    border: 0;
    outline: none;
  }

  .search-field input::placeholder {
    color: var(--text-tertiary);
    opacity: 1;
  }

  .search-field input::-webkit-search-cancel-button {
    display: none;
  }

  .search-kbd {
    display: inline-flex;
    align-items: center;
    flex: 0 0 auto;
    height: 26px;
    padding: 0 8px;
    color: var(--text-secondary);
    font: 500 11px/1 var(--font-body);
    white-space: nowrap;
    background: #f3f5f8;
    border: 1px solid #e8ebf0;
    border-radius: 8px;
  }

  .search-clear {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 30px;
    width: 30px;
    height: 30px;
    padding: 0;
    color: var(--text-tertiary);
    background: transparent;
    border: 0;
    border-radius: 50%;
    cursor: pointer;
    transition:
      color 0.18s ease,
      background-color 0.18s ease;
  }

  .search-clear:hover {
    color: var(--text);
    background: #f1f3f4;
  }

  .top-actions {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-left: auto;
  }

  .top-add {
    height: 46px;
    padding: 0 19px 0 16px;
    box-shadow: 0 8px 18px -10px rgba(26, 115, 232, 0.55);
  }

  .page {
    width: 100%;
    max-width: 1280px;
    margin: 0 auto;
    padding: 0 44px 48px;
  }

  .hero {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 28px;
    min-height: 188px;
    padding: 26px 0;
  }

  .hero-copy {
    min-width: 0;
    max-width: 760px;
  }

  .hero-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 28px;
    padding: 0 11px 0 10px;
    margin: 0 0 15px;
    color: var(--text-secondary);
    font-size: 12.5px;
    font-weight: 500;
    line-height: 1;
    letter-spacing: 0.01em;
    background: rgba(255, 255, 255, 0.78);
    border: 1px solid var(--outline);
    border-radius: 999px;
    box-shadow: var(--shadow-card);
  }

  .eyebrow-dot {
    width: 6px;
    height: 6px;
    background: var(--hero-accent);
    border-radius: 50%;
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--hero-accent) 14%, transparent);
  }

  .hero h1 {
    margin: 0;
    color: var(--text);
    font-family: var(--font-display);
    font-size: clamp(29px, 2.9vw, 39px);
    font-weight: 600;
    line-height: 1.25;
    letter-spacing: -0.032em;
    text-wrap: balance;
  }

  .hero-subtitle {
    max-width: 650px;
    margin: 10px 0 0;
    color: var(--text-secondary);
    font-size: 14.5px;
    line-height: 1.75;
    text-wrap: pretty;
  }

  .hero-art {
    position: relative;
    display: none;
    flex: 0 0 238px;
    width: 238px;
    height: 154px;
    margin-right: 6px;
  }

  .art-orbit {
    position: absolute;
    top: -8px;
    left: 43px;
    width: 172px;
    height: 172px;
    border: 1.5px dashed color-mix(in srgb, var(--hero-accent) 30%, transparent);
    border-radius: 50%;
    animation: orbit 46s linear infinite;
  }

  .art-orbit::before {
    position: absolute;
    top: 22px;
    right: 19px;
    width: 11px;
    height: 11px;
    content: '';
    background: #fbbc04;
    border-radius: 50%;
    box-shadow: 0 0 0 4px rgba(251, 188, 4, 0.16);
  }

  .art-orb {
    position: absolute;
    top: 16px;
    left: 68px;
    z-index: 1;
    display: grid;
    place-items: center;
    width: 132px;
    height: 132px;
    background: radial-gradient(
      circle at 30% 24%,
      #fff 0%,
      color-mix(in srgb, var(--hero-accent) 16%, white) 68%,
      color-mix(in srgb, var(--hero-accent) 24%, white) 100%
    );
    border: 1px solid rgba(255, 255, 255, 0.9);
    border-radius: 42px;
    box-shadow:
      0 28px 46px -26px color-mix(in srgb, var(--hero-accent) 55%, transparent),
      inset 0 1px 0 rgba(255, 255, 255, 0.85);
    transform: rotate(-5deg);
  }

  .art-orb-inner {
    display: grid;
    place-items: center;
    width: 78px;
    height: 78px;
    color: var(--hero-accent);
    background: rgba(255, 255, 255, 0.94);
    border-radius: 25px;
    box-shadow: 0 12px 24px -14px color-mix(in srgb, var(--hero-accent) 42%, transparent);
    transform: rotate(5deg);
  }

  .art-chip {
    position: absolute;
    z-index: 2;
    display: grid;
    place-items: center;
    width: 46px;
    height: 46px;
    background: #fff;
    border-radius: 15px;
    box-shadow:
      0 14px 26px -14px rgba(32, 33, 36, 0.28),
      0 0 0 1px rgba(60, 64, 67, 0.04);
  }

  .art-chip.chip-one {
    top: 27px;
    left: 5px;
    color: #e8467c;
    background: #fff6f9;
    transform: rotate(-10deg);
  }

  .art-chip.chip-two {
    right: 2px;
    bottom: 9px;
    width: 42px;
    height: 42px;
    color: #f29900;
    background: #fff9ed;
    border-radius: 14px;
    transform: rotate(9deg);
  }

  .art-spark {
    position: absolute;
    top: 0;
    right: 37px;
    z-index: 2;
    color: #fbbc04;
    filter: drop-shadow(0 4px 6px rgba(251, 188, 4, 0.2));
  }

  .site-section + .site-section {
    margin-top: 38px;
  }

  .section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 16px;
  }

  .section-heading {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  .section-icon {
    display: grid;
    place-items: center;
    flex: 0 0 40px;
    width: 40px;
    height: 40px;
    color: var(--accent);
    background: color-mix(in srgb, var(--accent) 11%, white);
    border-radius: 13px;
  }

  .section-copy {
    min-width: 0;
  }

  .section-copy h2 {
    margin: 0;
    overflow: hidden;
    color: var(--text);
    font-family: var(--font-display);
    font-size: 19px;
    font-weight: 600;
    line-height: 1.3;
    letter-spacing: -0.015em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .section-copy span {
    display: block;
    margin-top: 2px;
    color: var(--text-tertiary);
    font-size: 12px;
    line-height: 1.35;
  }

  .section-add {
    flex: 0 0 auto;
    color: var(--text-secondary);
  }

  .site-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 18px;
  }

  .subgroups {
    display: flex;
    flex-direction: column;
    gap: 26px;
  }

  .subgroup {
    min-width: 0;
  }

  .subgroup-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 32px;
    margin-bottom: 11px;
    padding: 0 2px;
  }

  .subgroup-title {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .subgroup-mark {
    flex: 0 0 6px;
    width: 6px;
    height: 6px;
    background: var(--accent);
    border-radius: 50%;
  }

  .subgroup-title h3 {
    margin: 0;
    overflow: hidden;
    color: #3c4043;
    font-family: var(--font-display);
    font-size: 15.5px;
    font-weight: 600;
    line-height: 1.4;
    letter-spacing: -0.01em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .subgroup-count {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    min-width: 24px;
    height: 22px;
    padding: 0 7px;
    color: var(--text-secondary);
    font-size: 11.5px;
    font-weight: 500;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    background: rgba(255, 255, 255, 0.72);
    border: 1px solid var(--outline);
    border-radius: 999px;
  }

  .subgroup-add {
    flex: 0 0 auto;
    height: 32px;
    padding: 0 10px;
    color: var(--text-tertiary);
    font-size: 12.5px;
  }

  .empty-inline {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 18px 20px;
    background: rgba(255, 255, 255, 0.65);
    border: 1px dashed var(--outline-strong);
    border-radius: 20px;
  }

  .empty-inline-copy {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  .empty-inline-icon {
    display: grid;
    place-items: center;
    flex: 0 0 40px;
    width: 40px;
    height: 40px;
    color: var(--text-tertiary);
    background: #fff;
    border: 1px solid var(--outline);
    border-radius: 13px;
  }

  .empty-inline-copy > div {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .empty-inline-copy strong {
    color: var(--text);
    font-size: 13.5px;
    font-weight: 500;
    line-height: 1.4;
  }

  .empty-inline-copy div span {
    color: var(--text-tertiary);
    font-size: 12.5px;
    line-height: 1.5;
  }

  .empty-inline.compact {
    padding: 14px 16px;
    background: rgba(255, 255, 255, 0.52);
    border-radius: 17px;
  }

  .empty-inline.compact .empty-inline-icon {
    flex-basis: 36px;
    width: 36px;
    height: 36px;
    border-radius: 11px;
  }

  .empty-panel {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 64px 24px 58px;
    text-align: center;
    background: rgba(255, 255, 255, 0.7);
    border: 1px dashed var(--outline-strong);
    border-radius: 26px;
  }

  .empty-art {
    display: grid;
    place-items: center;
    width: 82px;
    height: 82px;
    margin-bottom: 20px;
    color: var(--empty-accent, var(--primary));
    background: color-mix(in srgb, var(--empty-accent, var(--primary)) 10%, white);
    border: 1px solid color-mix(in srgb, var(--empty-accent, var(--primary)) 14%, white);
    border-radius: 26px;
    box-shadow: 0 16px 30px -22px color-mix(in srgb, var(--empty-accent, var(--primary)) 45%, transparent);
    transform: rotate(-4deg);
  }

  .empty-art :global(.icon) {
    transform: rotate(4deg);
  }

  .empty-panel h2 {
    margin: 0;
    color: var(--text);
    font-family: var(--font-display);
    font-size: 23px;
    font-weight: 600;
    line-height: 1.35;
    letter-spacing: -0.02em;
  }

  .empty-panel p {
    max-width: 430px;
    margin: 8px 0 0;
    color: var(--text-secondary);
    font-size: 14px;
    line-height: 1.7;
  }

  .empty-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
    margin-top: 22px;
  }

  .page-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 52px;
    padding-top: 20px;
    color: var(--text-tertiary);
    font-size: 12px;
    line-height: 1.5;
    border-top: 1px solid var(--outline);
  }

  .sidebar-scrim {
    display: none;
  }

  .toast {
    position: fixed;
    bottom: 28px;
    left: 50%;
    z-index: 120;
    display: flex;
    align-items: center;
    gap: 8px;
    max-width: calc(100vw - 32px);
    padding: 11px 16px 11px 12px;
    color: #fff;
    font-size: 13.5px;
    font-weight: 500;
    line-height: 1.4;
    text-align: center;
    background: #202124;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 14px;
    box-shadow: 0 20px 40px -18px rgba(15, 23, 42, 0.5);
    transform: translateX(-50%);
    animation: toast-in 0.24s cubic-bezier(0.2, 0, 0, 1) both;
  }

  .toast :global(.icon) {
    color: #81c995;
  }

  @keyframes orbit {
    to {
      transform: rotate(360deg);
    }
  }

  @keyframes toast-in {
    from {
      opacity: 0;
      transform: translate(-50%, 10px);
    }
    to {
      opacity: 1;
      transform: translate(-50%, 0);
    }
  }

  @keyframes scrim-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  @media (min-width: 1280px) {
    .hero-art {
      display: block;
    }
  }

  @media (max-width: 1270px) {
    .site-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 1024px) {
    .main {
      margin-left: 0;
    }

    .mobile-menu {
      display: inline-flex;
    }

    .sidebar-scrim {
      position: fixed;
      inset: 0;
      z-index: 55;
      display: block;
      width: 100%;
      height: 100%;
      padding: 0;
      background: rgba(24, 32, 45, 0.36);
      border: 0;
      backdrop-filter: blur(3px);
      cursor: default;
      animation: scrim-in 0.22s ease both;
    }
  }

  @media (max-width: 760px) {
    .topbar {
      padding: 14px 18px 6px;
    }

    .topbar-inner {
      gap: 10px;
    }

    .page {
      padding: 0 18px 36px;
    }

    .hero {
      min-height: 0;
      padding: 20px 0 24px;
    }

    .hero-eyebrow {
      margin-bottom: 12px;
    }

    .hero-subtitle {
      margin-top: 8px;
      font-size: 13.5px;
      line-height: 1.7;
    }

    .site-section + .site-section {
      margin-top: 30px;
    }

    .site-grid {
      gap: 14px;
    }

    .subgroups {
      gap: 22px;
    }

    .subgroup-head {
      min-height: 30px;
      margin-bottom: 10px;
    }

    .subgroup-add {
      height: 30px;
      padding: 0 8px;
    }

    .empty-panel {
      padding: 46px 20px 42px;
      border-radius: 22px;
    }

    .empty-panel h2 {
      font-size: 20px;
    }

    .empty-inline {
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;
      padding: 16px;
    }

    .page-footer {
      margin-top: 38px;
      padding-top: 16px;
    }
  }

  @media (max-width: 640px) {
    .site-grid {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 560px) {
    .search-field {
      height: 46px;
      padding: 0 11px 0 13px;
      gap: 8px;
    }

    .search-kbd {
      display: none;
    }

    .top-add {
      width: 46px;
      height: 46px;
      padding: 0;
    }

    .top-add-label {
      display: none;
    }

    .hero {
      padding-top: 16px;
    }

    .hero h1 {
      font-size: 28px;
      letter-spacing: -0.025em;
    }

    .hero-subtitle {
      font-size: 13px;
    }

    .section-heading {
      gap: 10px;
    }

    .section-icon {
      flex-basis: 36px;
      width: 36px;
      height: 36px;
      border-radius: 12px;
    }

    .section-copy h2 {
      font-size: 17.5px;
    }

    .subgroup-title h3 {
      font-size: 15px;
    }

    .section-add {
      padding: 0 10px;
    }

    .toast {
      bottom: 18px;
      font-size: 13px;
    }

    .page-footer {
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
    }
  }
</style>
