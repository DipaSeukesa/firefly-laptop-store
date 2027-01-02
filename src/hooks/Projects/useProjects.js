import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { LEGACY_STORAGE_KEY } from '../../components/Projects/projectConstants';

const normalizeProject = (row) => ({
  ...row,
  tools: [...(row.project_tools || [])].sort(
    (a, b) => new Date(a.created_at) - new Date(b.created_at)
  ),
  tasks: [...(row.project_tasks || [])].sort(
    (a, b) => new Date(a.created_at) - new Date(b.created_at)
  ),
});

export const useProjects = () => {
  const [projects, setProjects] = useState([]);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const migrateLegacyLocalStorage = useCallback(async () => {
    try {
      const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) return false;
      const legacyList = JSON.parse(raw);
      if (!Array.isArray(legacyList) || legacyList.length === 0) return false;

      for (const item of legacyList) {
        const { data: insertedProj, error: projErr } = await supabase
          .from('projects')
          .insert({
            title: String(item.title || 'Project Tanpa Judul').trim(),
            type: item.type || 'Project Utama',
            status: item.status || 'Berjalan',
            notes: item.notes || '',
          })
          .select()
          .single();

        if (projErr || !insertedProj) continue;

        if (Array.isArray(item.tools) && item.tools.length > 0) {
          await supabase.from('project_tools').insert(
            item.tools.map((t) => ({
              project_id: insertedProj.id,
              asset_id: t.assetId ? Number(t.assetId) || null : null,
              name: String(t.name || 'Alat').trim(),
              qty_needed: Math.max(1, Number(t.qtyNeeded) || 1),
              est_cost: Math.max(0, Number(t.estCost) || 0),
            }))
          );
        }

        if (Array.isArray(item.tasks) && item.tasks.length > 0) {
          await supabase.from('project_tasks').insert(
            item.tasks.map((task) => ({
              project_id: insertedProj.id,
              text: String(task.text || '').trim(),
              done: Boolean(task.done),
            }))
          );
        }
      }

      localStorage.removeItem(LEGACY_STORAGE_KEY);
      return true;
    } catch (err) {
      console.error('Gagal migrasi data project lokal:', err);
      return false;
    }
  }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [projRes, assetRes] = await Promise.all([
        supabase
          .from('projects')
          .select('*, project_tools(*), project_tasks(*)')
          .order('created_at', { ascending: false }),
        supabase
          .from('assets')
          .select(
            'id, nama_barang, kode_unit, qty, lokasi_penyimpanan, kondisi, status_barang, harga_modal, kategori_layer'
          )
          .order('nama_barang'),
      ]);

      if (projRes.error) throw projRes.error;
      if (assetRes.error) throw assetRes.error;

      let projectRows = projRes.data || [];
      if (projectRows.length === 0) {
        const migrated = await migrateLegacyLocalStorage();
        if (migrated) {
          const { data: refreshed, error: refreshErr } = await supabase
            .from('projects')
            .select('*, project_tools(*), project_tasks(*)')
            .order('created_at', { ascending: false });
          if (!refreshErr && refreshed) projectRows = refreshed;
        }
      }

      setProjects(projectRows.map(normalizeProject));
      setAssets(assetRes.data || []);
    } catch (err) {
      console.error('Gagal memuat data projects:', err);
      setError(err?.message || 'Gagal memuat data project dari Supabase.');
    } finally {
      setLoading(false);
    }
  }, [migrateLegacyLocalStorage]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const createProject = async (payload) => {
    const { data, error: insertErr } = await supabase
      .from('projects')
      .insert({
        title: payload.title.trim(),
        type: payload.type,
        status: payload.status || 'Mengerjakan',
        client_name: (payload.clientName || '').trim(),
        due_date: payload.dueDate || null,
        notes: (payload.notes || '').trim(),
      })
      .select()
      .single();

    if (insertErr) throw insertErr;

    let insertedTools = [];
    if (Array.isArray(payload.tools) && payload.tools.length > 0) {
      const { data: toolsData, error: toolsErr } = await supabase
        .from('project_tools')
        .insert(
          payload.tools.map((t) => ({
            project_id: data.id,
            asset_id: t.assetId ? Number(t.assetId) : null,
            name: String(t.name || '').trim(),
            qty_needed: Math.max(1, Number(t.qtyNeeded) || 1),
            est_cost: Math.max(0, Number(t.estCost) || 0),
          }))
        )
        .select();
      if (toolsErr) throw toolsErr;
      insertedTools = toolsData || [];
    }

    let insertedTasks = [];
    if (Array.isArray(payload.tasks) && payload.tasks.length > 0) {
      const { data: tasksData, error: tasksErr } = await supabase
        .from('project_tasks')
        .insert(
          payload.tasks
            .map((t) => String(t || '').trim())
            .filter(Boolean)
            .map((text) => ({
              project_id: data.id,
              text,
              done: false,
            }))
        )
        .select();
      if (tasksErr) throw tasksErr;
      insertedTasks = tasksData || [];
    }

    const normalized = normalizeProject({
      ...data,
      project_tools: insertedTools,
      project_tasks: insertedTasks,
    });
    setProjects((prev) => [normalized, ...prev]);
    return normalized;
  };

  const updateProjectStatus = async (projectId, nextStatus) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, status: nextStatus } : p))
    );
    const { error: updateErr } = await supabase
      .from('projects')
      .update({ status: nextStatus })
      .eq('id', projectId);

    if (updateErr) {
      await fetchAll();
      throw updateErr;
    }
  };

  const updateProject = async (projectId, payload) => {
    const patch = {
      title: payload.title.trim(),
      type: payload.type,
      status: payload.status || 'Mengerjakan',
      client_name: (payload.clientName || '').trim(),
      due_date: payload.dueDate || null,
      notes: (payload.notes || '').trim(),
    };

    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, ...patch } : p))
    );

    const { error: updateErr } = await supabase
      .from('projects')
      .update(patch)
      .eq('id', projectId);

    if (updateErr) {
      await fetchAll();
      throw updateErr;
    }
  };

  const deleteProject = async (projectId) => {
    const { error: delErr } = await supabase.from('projects').delete().eq('id', projectId);
    if (delErr) throw delErr;
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
  };

  const addTool = async (projectId, { assetId, name, qtyNeeded, estCost }) => {
    const { data, error: insertErr } = await supabase
      .from('project_tools')
      .insert({
        project_id: projectId,
        asset_id: assetId ? Number(assetId) : null,
        name: name.trim(),
        qty_needed: Math.max(1, Number(qtyNeeded) || 1),
        est_cost: Math.max(0, Number(estCost) || 0),
      })
      .select()
      .single();

    if (insertErr) throw insertErr;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId ? { ...p, tools: [...(p.tools || []), data] } : p
      )
    );
    return data;
  };

  const removeTool = async (projectId, toolId) => {
    const { error: delErr } = await supabase
      .from('project_tools')
      .delete()
      .eq('id', toolId);

    if (delErr) throw delErr;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, tools: (p.tools || []).filter((t) => t.id !== toolId) }
          : p
      )
    );
  };

  const addTask = async (projectId, text) => {
    const { data, error: insertErr } = await supabase
      .from('project_tasks')
      .insert({
        project_id: projectId,
        text: text.trim(),
        done: false,
      })
      .select()
      .single();

    if (insertErr) throw insertErr;
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        const nextStatus = p.status === 'Selesai' ? 'Mengerjakan' : p.status;
        return { ...p, status: nextStatus, tasks: [...(p.tasks || []), data] };
      })
    );

    const target = projects.find((p) => p.id === projectId);
    if (target?.status === 'Selesai') {
      await supabase.from('projects').update({ status: 'Mengerjakan' }).eq('id', projectId);
    }

    return data;
  };

  const toggleTask = async (projectId, taskId, currentDone) => {
    const nextDone = !currentDone;
    const targetProject = projects.find((p) => p.id === projectId);
    const updatedTasks = (targetProject?.tasks || []).map((t) =>
      t.id === taskId ? { ...t, done: nextDone } : t
    );

    let nextProjectStatus = targetProject?.status;
    if (updatedTasks.length > 0 && updatedTasks.every((t) => t.done)) {
      nextProjectStatus = 'Selesai';
    } else if (targetProject?.status === 'Selesai' && !nextDone) {
      nextProjectStatus = 'Mengerjakan';
    }

    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              status: nextProjectStatus || p.status,
              tasks: (p.tasks || []).map((t) =>
                t.id === taskId ? { ...t, done: nextDone } : t
              ),
            }
          : p
      )
    );

    const { error: updateErr } = await supabase
      .from('project_tasks')
      .update({ done: nextDone })
      .eq('id', taskId);

    if (updateErr) {
      await fetchAll();
      throw updateErr;
    }

    if (nextProjectStatus && nextProjectStatus !== targetProject?.status) {
      const { error: statusErr } = await supabase
        .from('projects')
        .update({ status: nextProjectStatus })
        .eq('id', projectId);
      if (statusErr) {
        await fetchAll();
        throw statusErr;
      }
    }
  };

  const removeTask = async (projectId, taskId) => {
    const { error: delErr } = await supabase
      .from('project_tasks')
      .delete()
      .eq('id', taskId);

    if (delErr) throw delErr;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, tasks: (p.tasks || []).filter((t) => t.id !== taskId) }
          : p
      )
    );
  };

  return {
    projects,
    assets,
    loading,
    error,
    refresh: fetchAll,
    createProject,
    updateProjectStatus,
    updateProject,
    deleteProject,
    addTool,
    removeTool,
    addTask,
    toggleTask,
    removeTask,
  };
};
