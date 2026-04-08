function toBooleanMap(items = []) {
  const map = {};
  items.forEach((item) => {
    if (!item?.id) return;
    map[String(item.id)] = item.visible !== false;
  });
  return map;
}

export function beginIsolationSnapshot(objects = []) {
  return {
    active: true,
    objectVisibility: toBooleanMap(objects)
  };
}

export function applyIsolationVisibility(objects = [], selectedId, options = {}) {
  if (!selectedId) return [];
  const keepSelected = options.keepSelected !== false;
  return objects.map((item) => ({
    id: item.id,
    visible: keepSelected ? item.id === selectedId : false
  }));
}

export function restoreIsolationVisibility(objects = [], isolationState) {
  if (!isolationState?.active || !isolationState.objectVisibility) {
    return [];
  }

  return objects.map((item) => {
    const stored = isolationState.objectVisibility[item.id];
    return {
      id: item.id,
      visible: stored !== false
    };
  });
}
