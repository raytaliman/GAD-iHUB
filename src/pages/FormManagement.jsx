import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  ChevronDown,
  ChevronUp,
  FolderPlus,
  AlertTriangle,
  SlidersHorizontal,
  ListOrdered,
  Sparkles,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { supabase } from '../lib/supabase';
import { addLog } from '../lib/systemLogs';
import { EVAL_OPTIONS, OVERALL_SATISFACTION_OPTIONS } from '../constants/feedback';

const LOCAL_STORAGE_KEY = 'csf_form_sections_custom_v1';

// Core seeded evaluation questions that must always be preserved
const SEEDED_SECTIONS = [
  {
    key: 'part2',
    label: 'Part II – Facility and Service Evaluation',
    description: 'Rates station cleanliness, safety, comfort, toys, accessibility, and maintenance.',
    isSeeded: true,
    sort_order: 0,
    questions: [
      { key: 'cleanliness_safety', label: 'Cleanliness and safety of the station', sort_order: 0, answer_type: 'emoji', isSeeded: true },
      { key: 'child_comfort', label: "Child's comfort and enjoyment in the facility", sort_order: 1, answer_type: 'emoji', isSeeded: true },
      { key: 'toys_materials', label: 'Availability and quality of toys/materials', sort_order: 2, answer_type: 'emoji', isSeeded: true },
      { key: 'staff_attentiveness', label: 'Attentiveness and support of staff', sort_order: 3, answer_type: 'emoji', isSeeded: true },
      { key: 'accessibility_convenience', label: 'Accessibility and convenience of location', sort_order: 4, answer_type: 'emoji', isSeeded: true },
      { key: 'maintenance_upkeep', label: 'Maintenance and upkeep of the facility', sort_order: 5, answer_type: 'emoji', isSeeded: true },
      { key: 'staff_responsiveness', label: "Responsiveness of staff to parents' concerns", sort_order: 6, answer_type: 'emoji', isSeeded: true },
    ],
  },
  {
    key: 'part3',
    label: 'Part III – Staff Evaluation',
    description: 'Rates staff attentiveness, friendliness, and responsiveness.',
    isSeeded: true,
    sort_order: 1,
    questions: [
      { key: 'staff_eval_attentiveness', label: 'Attentiveness and support of staff', sort_order: 0, answer_type: 'emoji', isSeeded: true },
      { key: 'staff_eval_friendliness', label: 'Friendliness and courtesy', sort_order: 1, answer_type: 'emoji', isSeeded: true },
      { key: 'staff_eval_responsiveness', label: "Responsiveness to parents' concerns", sort_order: 2, answer_type: 'emoji', isSeeded: true },
    ],
  },
  {
    key: 'part4',
    label: 'Part IV – Overall Satisfaction',
    description: 'Gathers overall user satisfaction and general experience rating.',
    isSeeded: true,
    sort_order: 2,
    questions: [
      { key: 'overall_satisfaction', label: 'How satisfied are you with your overall experience using the Child-Minding Station?', sort_order: 0, answer_type: 'satisfaction', isSeeded: true },
    ],
  },
];

const ANSWER_TYPES = [
  { value: 'emoji', label: 'Rating (Emoji Scale)', icon: '😃', desc: '5 smileys: 😃 Excellent to 😞 Poor' },
  { value: 'satisfaction', label: 'Satisfaction Scale', icon: '★', desc: '5 levels: Very Satisfied to Dissatisfied' },
  { value: 'text', label: 'Text / Open Feedback', icon: '📝', desc: 'Free-form written response' },
  { value: 'radio', label: 'Multiple Choice', icon: '🔘', desc: 'Single select radio options' },
];

/**
 * Normalizes question object
 */
function normQuestion(q, partKey) {
  const seededKeys = SEEDED_SECTIONS.flatMap(s => s.questions.map(sq => sq.key));
  return {
    id: q.id ?? q.key,
    key: q.key,
    label: q.label,
    sort_order: q.sort_order ?? 0,
    part: partKey,
    answer_type: q.answer_type ?? 'emoji',
    options: Array.isArray(q.options) ? q.options : [],
    isSeeded: seededKeys.includes(q.key),
  };
}

/**
 * Roman numerals helper for naming new parts
 */
const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export default function FormManagement() {
  const [sections, setSections] = useState(SEEDED_SECTIONS);
  const [loading, setLoading] = useState(true);

  // Question editing state
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [editFormData, setEditFormData] = useState({ label: '', answer_type: 'emoji', optionsText: '' });
  const [addingToSection, setAddingToSection] = useState(null); // section key
  const [newQuestionType, setNewQuestionType] = useState('emoji');
  const [newQuestionLabel, setNewQuestionLabel] = useState('');
  const [newQuestionOptions, setNewQuestionOptions] = useState('Option 1, Option 2, Option 3');
  const [deleteConfirm, setDeleteConfirm] = useState(null); // question object

  // Section (Part) management state
  const [isAddingPart, setIsAddingPart] = useState(false);
  const [newPartTitle, setNewPartTitle] = useState('');
  const [newPartDescription, setNewPartDescription] = useState('');
  const [editingSectionKey, setEditingSectionKey] = useState(null);
  const [editSectionTitle, setEditSectionTitle] = useState('');
  const [editSectionDescription, setEditSectionDescription] = useState('');
  const [deleteSectionConfirm, setDeleteSectionConfirm] = useState(null); // section object

  // Sidebar target section selector for quick-add tool
  const [sidebarTargetSection, setSidebarTargetSection] = useState('part2');

  const [saving, setSaving] = useState(false);

  /**
   * Loads form sections and questions from Supabase or fallback
   */
  const loadFormStructure = useCallback(async () => {
    setLoading(true);
    try {
      let loadedSections = SEEDED_SECTIONS;

      // Check localStorage for offline/cached parts
      try {
        const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            loadedSections = parsed;
          }
        }
      } catch (_) {}

      if (!supabase) {
        setSections(loadedSections);
        setSidebarTargetSection(loadedSections[0]?.key || 'part2');
        setLoading(false);
        return;
      }

      // Fetch both form_parts and questions from Supabase
      const [partsRes, questionsRes] = await Promise.all([
        supabase.from('form_parts').select('id, key, sort_order, label').order('sort_order', { ascending: true }),
        supabase.from('questions').select('id, part, sort_order, key, label, answer_type, options').order('sort_order', { ascending: true }),
      ]);

      const dbParts = partsRes.data;
      const dbQuestions = questionsRes.data || [];

      if (dbParts && dbParts.length > 0) {
        // Map database parts and merge with seeded defaults
        const merged = dbParts.map((bp) => {
          const seededMatch = SEEDED_SECTIONS.find((s) => s.key === bp.key);
          const partQuestions = dbQuestions
            .filter((q) => q.part === bp.key)
            .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
            .map((q) => normQuestion(q, bp.key));

          return {
            id: bp.id,
            key: bp.key,
            label: bp.label,
            description: seededMatch?.description || '',
            sort_order: bp.sort_order ?? 0,
            isSeeded: !!seededMatch,
            questions: partQuestions.length > 0 ? partQuestions : (seededMatch ? seededMatch.questions : []),
          };
        });

        // Ensure all seeded sections exist in case any wasn't in dbParts
        SEEDED_SECTIONS.forEach((s) => {
          if (!merged.some((m) => m.key === s.key)) {
            const partQuestions = dbQuestions
              .filter((q) => q.part === s.key)
              .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
              .map((q) => normQuestion(q, s.key));

            merged.push({
              ...s,
              questions: partQuestions.length > 0 ? partQuestions : s.questions,
            });
          }
        });

        // Sort by sort_order
        merged.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
        setSections(merged);
        setSidebarTargetSection(merged[0]?.key || 'part2');
        try {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
        } catch (_) {}
      } else if (dbQuestions.length > 0) {
        // Only questions returned; map them to seeded sections
        const mapped = SEEDED_SECTIONS.map((sec) => {
          const secQuestions = dbQuestions
            .filter((q) => q.part === sec.key)
            .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
            .map((q) => normQuestion(q, sec.key));

          return {
            ...sec,
            questions: secQuestions.length > 0 ? secQuestions : sec.questions,
          };
        });
        setSections(mapped);
        setSidebarTargetSection(mapped[0]?.key || 'part2');
      } else {
        setSections(loadedSections);
        setSidebarTargetSection(loadedSections[0]?.key || 'part2');
      }
    } catch (e) {
      console.warn('Form structure load error:', e);
      setSections(SEEDED_SECTIONS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFormStructure();
  }, [loadFormStructure]);

  // Sync to local storage
  const syncToStorage = (updated) => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    } catch (_) {}
  };

  /* =========================================================================
   * SECTION (PART) OPERATIONS: ADD, EDIT, DELETE, MOVE
   * ========================================================================= */

  /**
   * Suggests next default Roman numeral title for adding another section
   */
  const getNextPartSuggestion = () => {
    const nextIdx = sections.length + 1; // 1-based index (e.g. 4 -> V)
    const roman = ROMAN_NUMERALS[nextIdx - 1] || `${nextIdx}`;
    return `Part ${roman} – `;
  };

  /**
   * Opens the Add Part panel at the end of the form and scrolls down to it
   */
  const handleOpenAddPart = () => {
    setNewPartTitle(getNextPartSuggestion());
    setNewPartDescription('');
    setIsAddingPart(true);
    setAddingToSection(null);
    setEditingQuestionId(null);
    setEditingSectionKey(null);

    // Redirect / scroll to the bottom section where the builder card opens
    setTimeout(() => {
      const el = document.getElementById('new-section-builder-card');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const input = el.querySelector('input');
        if (input) input.focus();
      }
    }, 100);
  };

  /**
   * Creates and persists a new section/part in the evaluation form, redirecting to the end
   */
  const handleCreatePart = async () => {
    const trimmedTitle = newPartTitle.trim();
    if (!trimmedTitle) {
      toast.error('Please enter a title for the new section');
      return;
    }

    setSaving(true);
    try {
      const generatedKey = `part_${Date.now().toString(36)}`;
      const nextSortOrder = sections.length;

      if (supabase) {
        const { error: partErr } = await supabase.from('form_parts').insert({
          key: generatedKey,
          sort_order: nextSortOrder,
          label: trimmedTitle,
        });

        if (partErr) {
          console.warn('DB form_parts insert warning:', partErr);
        }
      }

      const newSec = {
        key: generatedKey,
        label: trimmedTitle,
        description: newPartDescription.trim(),
        sort_order: nextSortOrder,
        isSeeded: false,
        questions: [],
      };

      const updated = [...sections, newSec];
      setSections(updated);
      setSidebarTargetSection(generatedKey);
      syncToStorage(updated);

      addLog({
        action: 'add',
        target: 'Evaluation Form Part',
        details: `Created new evaluation section "${trimmedTitle}"`,
      });

      toast.success(`Section "${trimmedTitle}" added!`);
      setIsAddingPart(false);
      setNewPartTitle('');
      setNewPartDescription('');

      // Auto-open question builder on the newly added section at the end
      setAddingToSection(generatedKey);
      setNewQuestionType('emoji');
      setNewQuestionLabel('');

      // Redirect/scroll to the newly created section at the end
      setTimeout(() => {
        const el = document.getElementById(`section-${generatedKey}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 150);
    } catch (err) {
      console.error('Failed to create evaluation part:', err);
      toast.error(err.message || 'Failed to create section');
    } finally {
      setSaving(false);
    }
  };

  /**
   * Start editing a section's title and description
   */
  const handleStartEditSection = (sec) => {
    setEditingSectionKey(sec.key);
    setEditSectionTitle(sec.label);
    setEditSectionDescription(sec.description || '');
    setIsAddingPart(false);
    setAddingToSection(null);
  };

  /**
   * Saves updated section title and description
   */
  const handleSaveSectionEdit = async (secKey) => {
    const trimmedTitle = editSectionTitle.trim();
    if (!trimmedTitle) {
      toast.error('Section title cannot be empty');
      return;
    }

    setSaving(true);
    try {
      if (supabase) {
        const { error: updateErr } = await supabase
          .from('form_parts')
          .update({ label: trimmedTitle })
          .eq('key', secKey);

        if (updateErr) console.warn('form_parts update warning:', updateErr);
      }

      const updated = sections.map((s) =>
        s.key === secKey
          ? { ...s, label: trimmedTitle, description: editSectionDescription.trim() }
          : s
      );

      setSections(updated);
      syncToStorage(updated);

      addLog({
        action: 'edit',
        target: 'Evaluation Form Part',
        details: `Updated evaluation section title to "${trimmedTitle}"`,
      });

      toast.success('Section updated successfully');
      setEditingSectionKey(null);
    } catch (err) {
      console.error('Failed to update section:', err);
      toast.error(err.message || 'Failed to update section');
    } finally {
      setSaving(false);
    }
  };

  /**
   * Moves a section up or down in the evaluation hierarchy
   */
  const handleMoveSection = async (sectionIndex, direction) => {
    const targetIdx = direction === 'up' ? sectionIndex - 1 : sectionIndex + 1;
    if (targetIdx < 0 || targetIdx >= sections.length) return;

    const newSections = [...sections];
    const [moved] = newSections.splice(sectionIndex, 1);
    newSections.splice(targetIdx, 0, moved);

    const reordered = newSections.map((s, idx) => ({ ...s, sort_order: idx }));
    setSections(reordered);
    syncToStorage(reordered);

    if (supabase) {
      reordered.forEach(async (s) => {
        await supabase.from('form_parts').update({ sort_order: s.sort_order }).eq('key', s.key);
      });
    }
  };

  /**
   * Confirms and deletes a section (and its questions)
   */
  const handleConfirmDeleteSection = async () => {
    if (!deleteSectionConfirm) return;
    const secToDelete = deleteSectionConfirm;
    setSaving(true);

    try {
      if (supabase) {
        // Delete all associated questions first
        await supabase.from('questions').delete().eq('part', secToDelete.key);
        // Delete the section from form_parts
        await supabase.from('form_parts').delete().eq('key', secToDelete.key);
      }

      const updated = sections.filter((s) => s.key !== secToDelete.key);
      setSections(updated);
      if (sidebarTargetSection === secToDelete.key) {
        setSidebarTargetSection(updated[0]?.key || 'part2');
      }
      syncToStorage(updated);

      addLog({
        action: 'delete',
        target: 'Evaluation Form Part',
        details: `Deleted evaluation section "${secToDelete.label}" and its criteria`,
      });

      toast.success(`Section "${secToDelete.label}" removed from evaluation`);
      setDeleteSectionConfirm(null);
      if (addingToSection === secToDelete.key) setAddingToSection(null);
    } catch (err) {
      console.error('Delete section error:', err);
      toast.error(err.message || 'Failed to delete section');
    } finally {
      setSaving(false);
    }
  };

  /* =========================================================================
   * QUESTION OPERATIONS: ADD, EDIT, DELETE, MOVE
   * ========================================================================= */

  /**
   * Start editing a question card
   */
  const handleStartEdit = (q) => {
    setEditingQuestionId(q.id ?? q.key);
    setEditFormData({
      label: q.label,
      answer_type: q.answer_type || 'emoji',
      optionsText: Array.isArray(q.options) ? q.options.join(', ') : '',
    });
    setAddingToSection(null);
    setEditingSectionKey(null);
  };

  /**
   * Save question edits
   */
  const handleSaveEdit = async (sectionKey, question) => {
    const trimmedLabel = editFormData.label.trim();
    if (!trimmedLabel) {
      toast.error('Question title cannot be empty');
      return;
    }

    setSaving(true);
    try {
      const parsedOptions =
        editFormData.answer_type === 'radio'
          ? editFormData.optionsText.split(',').map((s) => s.trim()).filter(Boolean)
          : [];

      if (supabase && question.id && typeof question.id === 'string' && question.id.includes('-')) {
        const { error: updateErr } = await supabase
          .from('questions')
          .update({
            label: trimmedLabel,
            answer_type: editFormData.answer_type,
            options: parsedOptions.length > 0 ? parsedOptions : null,
          })
          .eq('id', question.id);

        if (updateErr) throw updateErr;
      }

      // Update local state
      const updated = sections.map((sec) =>
        sec.key === sectionKey
          ? {
              ...sec,
              questions: sec.questions.map((q) =>
                (q.id ?? q.key) === (question.id ?? question.key)
                  ? {
                      ...q,
                      label: trimmedLabel,
                      answer_type: editFormData.answer_type,
                      options: parsedOptions,
                    }
                  : q
              ),
            }
          : sec
      );

      setSections(updated);
      syncToStorage(updated);

      addLog({
        action: 'edit',
        target: 'Evaluation Form Question',
        details: `Updated question "${trimmedLabel}" in ${sectionKey}`,
      });

      toast.success('Question updated successfully!');
      setEditingQuestionId(null);
    } catch (err) {
      console.error('Failed to update question:', err);
      toast.error(err.message || 'Failed to save question edits');
    } finally {
      setSaving(false);
    }
  };

  /**
   * Handles question type preset click from the floating Form Builder Tools panel.
   * If question builder is already open for this section, simply updates the type without scrolling or resetting!
   */
  const handleQuickAddFromSidebar = (type) => {
    const targetKey = sidebarTargetSection || sections[0]?.key;
    if (!targetKey) {
      toast.error('Please add a section first');
      return;
    }

    // If question builder is already open on this section, just switch type without scroll or resetting input!
    if (addingToSection === targetKey) {
      setNewQuestionType(type);
      return;
    }

    // Otherwise, open question builder for this section
    setAddingToSection(targetKey);
    setNewQuestionType(type);
    setNewQuestionLabel('');
    setNewQuestionOptions('Option 1, Option 2, Option 3');
    setEditingQuestionId(null);
    setIsAddingPart(false);

    // Scroll gently to the question builder box
    setTimeout(() => {
      const boxEl = document.getElementById(`new-question-box-${targetKey}`);
      if (boxEl) {
        boxEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        const input = boxEl.querySelector('input');
        if (input) input.focus();
      }
    }, 60);
  };

  /**
   * Smoothly jump to a section card
   */
  const handleJumpToSection = (sectionKey) => {
    setSidebarTargetSection(sectionKey);
    const targetEl = document.getElementById(`section-${sectionKey}`);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  /**
   * Submit and add a new question to a section
   */
  const handleCreateQuestion = async (sectionKey) => {
    const trimmedLabel = newQuestionLabel.trim();
    if (!trimmedLabel) {
      toast.error('Please enter a question title');
      return;
    }

    setSaving(true);
    try {
      const targetSec = sections.find((s) => s.key === sectionKey);
      const maxOrder = targetSec ? targetSec.questions.length : 0;
      const generatedKey = `eval_${sectionKey}_${Date.now().toString(36)}`;
      const parsedOptions =
        newQuestionType === 'radio'
          ? newQuestionOptions.split(',').map((s) => s.trim()).filter(Boolean)
          : [];

      let newRecordId = generatedKey;

      if (supabase) {
        const { data: inserted, error: insertErr } = await supabase
          .from('questions')
          .insert({
            part: sectionKey,
            sort_order: maxOrder,
            key: generatedKey,
            label: trimmedLabel,
            answer_type: newQuestionType,
            options: parsedOptions.length > 0 ? parsedOptions : null,
          })
          .select('id')
          .single();

        if (insertErr) {
          console.warn('DB insert notice:', insertErr);
        } else if (inserted) {
          newRecordId = inserted.id;
        }
      }

      const newQ = {
        id: newRecordId,
        key: generatedKey,
        label: trimmedLabel,
        part: sectionKey,
        sort_order: maxOrder,
        answer_type: newQuestionType,
        options: parsedOptions,
        isSeeded: false,
      };

      const updated = sections.map((sec) =>
        sec.key === sectionKey
          ? { ...sec, questions: [...sec.questions, newQ] }
          : sec
      );

      setSections(updated);
      syncToStorage(updated);

      addLog({
        action: 'add',
        target: 'Evaluation Form Question',
        details: `Added "${trimmedLabel}" (${newQuestionType}) to ${targetSec?.label || sectionKey}`,
      });

      toast.success('Question added to evaluation form!');
      setAddingToSection(null);
      setNewQuestionLabel('');
    } catch (err) {
      console.error('Failed to add question:', err);
      toast.error(err.message || 'Failed to add question');
    } finally {
      setSaving(false);
    }
  };

  /**
   * Move question up or down within its section
   */
  const handleMoveQuestion = (sectionKey, questionIndex, direction) => {
    const targetSec = sections.find((s) => s.key === sectionKey);
    if (!targetSec) return;
    const targetIdx = direction === 'up' ? questionIndex - 1 : questionIndex + 1;
    if (targetIdx < 0 || targetIdx >= targetSec.questions.length) return;

    const newQuestions = [...targetSec.questions];
    const [moved] = newQuestions.splice(questionIndex, 1);
    newQuestions.splice(targetIdx, 0, moved);

    const reordered = newQuestions.map((q, idx) => ({ ...q, sort_order: idx }));

    const updated = sections.map((s) => (s.key === sectionKey ? { ...s, questions: reordered } : s));
    setSections(updated);
    syncToStorage(updated);

    if (supabase) {
      reordered.forEach(async (q) => {
        if (q.id && typeof q.id === 'string' && q.id.includes('-')) {
          await supabase.from('questions').update({ sort_order: q.sort_order }).eq('id', q.id);
        }
      });
    }
  };

  /**
   * Delete a question
   */
  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    const qToDelete = deleteConfirm;
    setSaving(true);

    try {
      if (supabase && qToDelete.id && typeof qToDelete.id === 'string' && qToDelete.id.includes('-')) {
        const { error: delErr } = await supabase.from('questions').delete().eq('id', qToDelete.id);
        if (delErr) throw delErr;
      }

      const updated = sections.map((sec) => ({
        ...sec,
        questions: sec.questions.filter((q) => (q.id ?? q.key) !== (qToDelete.id ?? qToDelete.key)),
      }));

      setSections(updated);
      syncToStorage(updated);

      addLog({
        action: 'delete',
        target: 'Evaluation Form Question',
        details: `Removed question "${qToDelete.label}" from evaluation form`,
      });

      toast.success('Question removed from form');
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Delete question error:', err);
      toast.error(err.message || 'Failed to delete question');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[400px] flex flex-col items-center justify-center p-8 text-center animate-fade-in">
        <div className="w-12 h-12 rounded-2xl bg-purple-50 text-[#7030a0] flex items-center justify-center animate-spin mb-3">
          <Sparkles size={24} />
        </div>
        <p className="text-sm font-bold text-slate-700">Loading Evaluation Form...</p>
        <p className="text-xs text-slate-400 mt-0.5">Fetching form sections and evaluation criteria</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1500px] mx-auto pb-16 animate-fade-in text-left">
      {/* Responsive Two-Column Layout: Form Canvas on Left, Floating Builder Tools on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        
        {/* =========================================================================
         * MAIN FORM CANVAS (Left Column: 8 Columns on lg)
         * ========================================================================= */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Form Sections & Question Cards List */}
          <div className="space-y-10">
            {sections.map((section, sIdx) => {
              const isAddingHere = addingToSection === section.key;
              const isEditingThisSection = editingSectionKey === section.key;

              return (
                <div key={section.key} id={`section-${section.key}`} className="space-y-4 scroll-mt-6">
                  {/* ================= SECTION TITLE BAR ================= */}
                  {isEditingThisSection ? (
                    <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-[#7030a0] shadow-xl shadow-purple-900/10 space-y-3 animate-scale-up text-left">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                        <span className="text-xs font-black text-[#7030a0] uppercase tracking-wider flex items-center gap-1.5">
                          <Pencil size={14} />
                          Edit Part {sIdx + 1} Title & Subtitle
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingSectionKey(null)}
                          className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                        >
                          <X size={16} />
                        </button>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">
                          Part Title *
                        </label>
                        <input
                          type="text"
                          value={editSectionTitle}
                          onChange={(e) => setEditSectionTitle(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-100 focus:border-[#7030a0]"
                          placeholder="e.g. Part II – Facility and Service Evaluation"
                          autoFocus
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">
                          Part Subtitle / Instructions
                        </label>
                        <input
                          type="text"
                          value={editSectionDescription}
                          onChange={(e) => setEditSectionDescription(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-100 focus:border-[#7030a0]"
                          placeholder="e.g. Rates station cleanliness, safety, comfort, toys, accessibility, and maintenance."
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setEditingSectionKey(null)}
                          className="px-3.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-500 hover:bg-slate-50 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveSectionEdit(section.key)}
                          disabled={saving || !editSectionTitle.trim()}
                          className="px-4 py-1.5 rounded-lg bg-[#7030a0] hover:bg-[#5b2783] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                        >
                          <Save size={13} />
                          <span>Save Changes</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-2 pt-1 border-b border-slate-200/80 pb-3.5">
                      <div
                        onClick={() => handleStartEditSection(section)}
                        className="cursor-pointer group/title flex-1 min-w-0"
                        title="Click to edit Part title or subtitle"
                      >
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="w-6 h-6 rounded-lg bg-violet-100 text-[#7030a0] flex items-center justify-center text-xs font-black">
                            {sIdx + 1}
                          </span>
                          <h3 className="text-sm sm:text-base font-black text-slate-800 tracking-tight group-hover/title:text-[#7030a0] transition-colors flex items-center gap-1.5">
                            <span>{section.label}</span>
                            <Pencil size={13} className="opacity-0 group-hover/title:opacity-70 text-slate-400 hover:text-[#7030a0] transition-opacity" />
                          </h3>
                          {section.isSeeded ? (
                            <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">
                              Core Seeded Part
                            </span>
                          ) : (
                            <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-50 text-[#7030a0] border border-purple-200">
                              Custom Part
                            </span>
                          )}
                          <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                            {section.questions.length} questions
                          </span>
                        </div>
                        <p className="text-[11px] font-medium text-slate-400 mt-1 ml-8 group-hover/title:text-slate-600 transition-colors">
                          {section.description || 'Click to add a subtitle / description for this part...'}
                        </p>
                      </div>

                      {/* Section Toolbar Actions - HIGH CONTRAST & VISIBLE */}
                      <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 border border-slate-200/90 rounded-xl shadow-xs self-start sm:self-auto ml-8 sm:ml-0 shrink-0">
                        {/* Move Section Up */}
                        <button
                          type="button"
                          onClick={() => handleMoveSection(sIdx, 'up')}
                          disabled={sIdx === 0}
                          title="Move section up"
                          className="p-1.5 rounded-lg text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-xs active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                        >
                          <ChevronUp size={16} strokeWidth={2.4} />
                        </button>
                        {/* Move Section Down */}
                        <button
                          type="button"
                          onClick={() => handleMoveSection(sIdx, 'down')}
                          disabled={sIdx === sections.length - 1}
                          title="Move section down"
                          className="p-1.5 rounded-lg text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-xs active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                        >
                          <ChevronDown size={16} strokeWidth={2.4} />
                        </button>
                        {/* Edit Section */}
                        <button
                          type="button"
                          onClick={() => handleStartEditSection(section)}
                          title="Edit part title & subtitle"
                          className="p-1.5 rounded-lg text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200/60 shadow-xs active:scale-95 transition-all cursor-pointer"
                        >
                          <Pencil size={15} strokeWidth={2.4} />
                        </button>
                        {/* Delete Section (Allowed for custom sections) */}
                        {!section.isSeeded && (
                          <button
                            type="button"
                            onClick={() => setDeleteSectionConfirm(section)}
                            title="Delete this section"
                            className="p-1.5 rounded-lg text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/60 shadow-xs active:scale-95 transition-all cursor-pointer"
                          >
                            <Trash2 size={15} strokeWidth={2.4} />
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Question Cards List */}
                  <div className="space-y-3.5">
                    {section.questions.map((q, qIdx) => {
                      const isEditing = editingQuestionId === (q.id ?? q.key);

                      if (isEditing) {
                        return (
                          /* ================= INLINE MS FORMS CARD EDITOR ================= */
                          <div
                            key={q.id ?? q.key}
                            className="bg-white rounded-3xl p-6 border-2 border-[#7030a0] shadow-xl shadow-purple-900/10 space-y-4 animate-scale-up text-left relative"
                          >
                            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
                              <span className="text-xs font-black text-[#7030a0] uppercase tracking-wider flex items-center gap-1.5">
                                <Pencil size={14} />
                                Editing Question {qIdx + 1} ({section.label})
                              </span>
                              <button
                                type="button"
                                onClick={() => setEditingQuestionId(null)}
                                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
                              >
                                <X size={18} />
                              </button>
                            </div>

                            {/* Question Title Input */}
                            <div>
                              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">
                                Question Title *
                              </label>
                              <input
                                type="text"
                                value={editFormData.label}
                                onChange={(e) => setEditFormData({ ...editFormData, label: e.target.value })}
                                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold text-slate-800 focus:outline-none focus:ring-4 focus:ring-violet-100 focus:border-[#7030a0] transition-all bg-white"
                                placeholder="Enter question title..."
                                autoFocus
                              />
                            </div>

                            {/* Answer Type Selector */}
                            <div>
                              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">
                                Answer Format
                              </label>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {ANSWER_TYPES.map((typeOpt) => {
                                  const isSelected = editFormData.answer_type === typeOpt.value;
                                  return (
                                    <button
                                      key={typeOpt.value}
                                      type="button"
                                      onClick={() => setEditFormData({ ...editFormData, answer_type: typeOpt.value })}
                                      className={`flex items-start gap-2.5 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                                        isSelected
                                          ? 'border-[#7030a0] bg-purple-50/60 ring-2 ring-[#7030a0]/20'
                                          : 'border-slate-200 hover:bg-slate-50'
                                      }`}
                                    >
                                      <span className="text-lg mt-0.5">{typeOpt.icon}</span>
                                      <div>
                                        <div className="text-xs font-bold text-slate-800">{typeOpt.label}</div>
                                        <p className="text-[10px] text-slate-400 font-medium leading-tight mt-0.5">{typeOpt.desc}</p>
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Multiple choice options input */}
                            {editFormData.answer_type === 'radio' && (
                              <div>
                                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">
                                  Choices (comma separated)
                                </label>
                                <input
                                  type="text"
                                  value={editFormData.optionsText}
                                  onChange={(e) => setEditFormData({ ...editFormData, optionsText: e.target.value })}
                                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-100 focus:border-[#7030a0]"
                                  placeholder="Option 1, Option 2, Option 3"
                                />
                              </div>
                            )}

                            {/* Card Edit Footer Actions */}
                            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                              <button
                                type="button"
                                onClick={() => setEditingQuestionId(null)}
                                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 text-xs font-bold transition-all cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveEdit(section.key, q)}
                                disabled={saving || !editFormData.label.trim()}
                                className="px-5 py-2 rounded-xl bg-[#7030a0] hover:bg-[#5b2783] text-white text-xs font-bold flex items-center gap-2 active:scale-95 shadow-md shadow-purple-900/10 transition-all disabled:opacity-50 cursor-pointer"
                              >
                                <Save size={14} />
                                {saving ? 'Saving...' : 'Save Changes'}
                              </button>
                            </div>
                          </div>
                        );
                      }

                      return (
                        /* ================= MICROSOFT FORMS QUESTION CARD ================= */
                        <div
                          key={q.id ?? q.key}
                          className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-all group text-left relative overflow-hidden"
                        >
                          {/* Left Accent Strip on Hover / Active */}
                          <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-transparent group-hover:bg-[#7030a0] transition-colors" />

                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-1.5 flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="w-5 h-5 rounded-md bg-slate-100 text-slate-500 text-[11px] font-black flex items-center justify-center shrink-0">
                                  {qIdx + 1}
                                </span>
                                <h4 className="text-xs sm:text-sm font-black text-slate-800 tracking-tight leading-snug">
                                  {q.label}
                                </h4>
                                {q.isSeeded ? (
                                  <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200 shrink-0">
                                    Seeded Criterion
                                  </span>
                                ) : (
                                  <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-violet-50 text-[#7030a0] border border-violet-100 shrink-0">
                                    Custom Criterion
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Card Action Toolbar - HIGH CONTRAST & ALWAYS VISIBLE */}
                            <div className="flex items-center gap-1.5 p-1 bg-slate-100/90 border border-slate-200/90 rounded-xl shadow-xs shrink-0">
                              {/* Move Up */}
                              <button
                                type="button"
                                onClick={() => handleMoveQuestion(section.key, qIdx, 'up')}
                                disabled={qIdx === 0}
                                title="Move up"
                                className="p-1.5 rounded-lg text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-xs active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                              >
                                <ChevronUp size={16} strokeWidth={2.4} />
                              </button>
                              {/* Move Down */}
                              <button
                                type="button"
                                onClick={() => handleMoveQuestion(section.key, qIdx, 'down')}
                                disabled={qIdx === section.questions.length - 1}
                                title="Move down"
                                className="p-1.5 rounded-lg text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-xs active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                              >
                                <ChevronDown size={16} strokeWidth={2.4} />
                              </button>
                              {/* Edit Button */}
                              <button
                                type="button"
                                onClick={() => handleStartEdit(q)}
                                title="Edit question"
                                className="p-1.5 rounded-lg text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200/60 shadow-xs active:scale-95 transition-all cursor-pointer"
                              >
                                <Pencil size={15} strokeWidth={2.4} />
                              </button>
                              {/* Delete Button */}
                              <button
                                type="button"
                                onClick={() => setDeleteConfirm(q)}
                                title="Delete question"
                                className="p-1.5 rounded-lg text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/60 shadow-xs active:scale-95 transition-all cursor-pointer"
                              >
                                <Trash2 size={15} strokeWidth={2.4} />
                              </button>
                            </div>
                          </div>

                          {/* Visual Answer Preview on the Card (MS Forms Visual Representation) */}
                          <div className="mt-4 pt-3.5 border-t border-slate-100">
                            {/* EMOJI SCALE: Shows the 5 integrated emojis: 😃 🙂 😐 😕 😞 */}
                            {q.answer_type === 'emoji' && (
                              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                                {EVAL_OPTIONS.map((opt) => (
                                  <div
                                    key={opt.value}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-100 bg-slate-50/70"
                                  >
                                    <span className="text-xl">{opt.emoji}</span>
                                    <span className="text-[10px] font-bold text-slate-600">{opt.label}</span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* SATISFACTION SCALE */}
                            {q.answer_type === 'satisfaction' && (
                              <div className="flex flex-wrap items-center gap-2">
                                {OVERALL_SATISFACTION_OPTIONS.map((opt) => (
                                  <div
                                    key={opt.label}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-100 bg-slate-50/70"
                                  >
                                    <span className="text-lg">{opt.emoji}</span>
                                    <span className="text-[10px] font-bold text-slate-600">{opt.label}</span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* TEXT INPUT */}
                            {q.answer_type === 'text' && (
                              <div className="p-2.5 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-slate-400 text-xs italic">
                                Visitor written response input box...
                              </div>
                            )}

                            {/* MULTIPLE CHOICE */}
                            {q.answer_type === 'radio' && (
                              <div className="flex flex-wrap items-center gap-3">
                                {(q.options && q.options.length > 0 ? q.options : ['Option 1', 'Option 2']).map((opt, i) => (
                                  <div key={i} className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                                    <div className="w-3.5 h-3.5 rounded-full border border-slate-300" />
                                    <span>{opt}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {/* ================= INLINE ADD QUESTION CARD (MS Forms Style) ================= */}
                    {isAddingHere && (
                      <div id={`new-question-box-${section.key}`} className="bg-white rounded-3xl p-6 border-2 border-dashed border-[#7030a0] shadow-lg space-y-4 animate-scale-up text-left scroll-mt-6">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                          <span className="text-xs font-black text-[#7030a0] uppercase tracking-wider flex items-center gap-1.5">
                            <Plus size={16} />
                            Add New Question to {section.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => setAddingToSection(null)}
                            className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                          >
                            <X size={18} />
                          </button>
                        </div>

                        {/* Title input */}
                        <div>
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">
                            Question Title *
                          </label>
                          <input
                            type="text"
                            value={newQuestionLabel}
                            onChange={(e) => setNewQuestionLabel(e.target.value)}
                            className="w-full border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold text-slate-800 focus:outline-none focus:ring-4 focus:ring-violet-100 focus:border-[#7030a0] transition-all"
                            placeholder="e.g. Quality of lighting and ventilation"
                            autoFocus
                          />
                        </div>

                        {/* Answer Type selection */}
                        <div>
                          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">
                            Answer Type
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {ANSWER_TYPES.map((typeOpt) => {
                              const isSelected = newQuestionType === typeOpt.value;
                              return (
                                <button
                                  key={typeOpt.value}
                                  type="button"
                                  onClick={() => setNewQuestionType(typeOpt.value)}
                                  className={`flex items-start gap-2.5 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                                    isSelected
                                      ? 'border-[#7030a0] bg-purple-50/60 ring-2 ring-[#7030a0]/20'
                                      : 'border-slate-200 hover:bg-slate-50'
                                  }`}
                                >
                                  <span className="text-lg mt-0.5">{typeOpt.icon}</span>
                                  <div>
                                    <div className="text-xs font-bold text-slate-800">{typeOpt.label}</div>
                                    <p className="text-[10px] text-slate-400 font-medium leading-tight mt-0.5">{typeOpt.desc}</p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Multiple choice options input */}
                        {newQuestionType === 'radio' && (
                          <div>
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">
                              Choices (comma separated)
                            </label>
                            <input
                              type="text"
                              value={newQuestionOptions}
                              onChange={(e) => setNewQuestionOptions(e.target.value)}
                              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-100 focus:border-[#7030a0]"
                              placeholder="e.g. Excellent, Good, Poor"
                            />
                          </div>
                        )}

                        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => setAddingToSection(null)}
                            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 text-xs font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCreateQuestion(section.key)}
                            disabled={saving || !newQuestionLabel.trim()}
                            className="px-5 py-2 rounded-xl bg-[#7030a0] hover:bg-[#5b2783] text-white text-xs font-bold flex items-center gap-2 active:scale-95 shadow-md shadow-purple-900/10 transition-all disabled:opacity-50 cursor-pointer"
                          >
                            <Plus size={15} />
                            {saving ? 'Adding...' : 'Add Question'}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Notice if section has no questions and question builder is not open */}
                    {section.questions.length === 0 && !isAddingHere && (
                      <div className="p-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 text-center text-xs text-slate-400 font-medium">
                        No criteria in this section yet. Select this section in the Form Builder Tools on the right to add criteria.
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ================= ADD NEW PART BUILDER (Rendered at the END of sections) ================= */}
          {isAddingPart && (
            <div id="new-section-builder-card" className="bg-white rounded-3xl p-6 sm:p-7 border-2 border-[#7030a0] shadow-xl shadow-purple-900/10 space-y-4 animate-scale-up text-left scroll-mt-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-violet-100 text-[#7030a0] flex items-center justify-center font-bold">
                    <FolderPlus size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-800">Add New Evaluation Section / Part</h3>
                    <p className="text-[11px] font-semibold text-slate-400">Creates a new section at the end of the evaluation form</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddingPart(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">
                  Part Title *
                </label>
                <input
                  type="text"
                  value={newPartTitle}
                  onChange={(e) => setNewPartTitle(e.target.value)}
                  placeholder="e.g. Part V – Digital Amenities & Equipment"
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-xs font-bold text-slate-800 focus:outline-none focus:ring-4 focus:ring-violet-100 focus:border-[#7030a0] transition-all bg-white"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">
                  Part Subtitle / Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={newPartDescription}
                  onChange={(e) => setNewPartDescription(e.target.value)}
                  placeholder="e.g. Rates station Wi-Fi, digital tablets, and electronic learning equipment."
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-100 focus:border-[#7030a0]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddingPart(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreatePart}
                  disabled={saving || !newPartTitle.trim()}
                  className="px-5 py-2 rounded-xl bg-[#7030a0] hover:bg-[#5b2783] text-white text-xs font-bold flex items-center gap-2 active:scale-95 shadow-md shadow-purple-900/10 transition-all disabled:opacity-50 cursor-pointer"
                >
                  <Plus size={15} />
                  {saving ? 'Creating...' : 'Create Section & Add Questions'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* =========================================================================
         * FLOATING BUILDER TOOLBOX (Right Column: 4 Columns on lg, Sticky / Floating, Non-scrollable)
         * ========================================================================= */}
        <div className="lg:col-span-4 sticky top-6 space-y-5 z-20">
          
          {/* Card 1: Form Builder Tools */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-lg shadow-purple-900/5 relative overflow-hidden">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-violet-100 text-[#7030a0] flex items-center justify-center font-bold">
                  <SlidersHorizontal size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800 tracking-tight">Form Builder Tools</h3>
                  <p className="text-[10px] font-semibold text-slate-400">Quickly add sections & criteria</p>
                </div>
              </div>
            </div>

            {/* Top Button: Add Section */}
            <div>
              <button
                type="button"
                onClick={handleOpenAddPart}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#7030a0] hover:bg-[#5b2783] text-white text-xs font-black shadow-md shadow-purple-900/15 active:scale-95 transition-all cursor-pointer"
              >
                <FolderPlus size={16} />
                <span>+ Add New Section / Part</span>
              </button>
            </div>

            {/* Distinct Divider Separating Section Adding from Question Adding */}
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase font-black tracking-wider text-slate-400">
                <span className="bg-white px-2.5">Add Criteria To Section</span>
              </div>
            </div>

            {/* Target Section Selector for Quick Question Add */}
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1.5">
                  Target Part for Criteria
                </label>
                <select
                  value={sidebarTargetSection}
                  onChange={(e) => {
                    const newKey = e.target.value;
                    setSidebarTargetSection(newKey);
                    if (addingToSection && addingToSection !== newKey) {
                      setAddingToSection(newKey);
                      setTimeout(() => {
                        const boxEl = document.getElementById(`new-question-box-${newKey}`);
                        if (boxEl) {
                          boxEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        }
                      }, 50);
                    }
                  }}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-bold text-slate-700 outline-none focus:border-[#7030a0] focus:ring-2 focus:ring-violet-100 transition-all cursor-pointer"
                >
                  {sections.map((sec, idx) => (
                    <option key={sec.key} value={sec.key}>
                      {idx + 1}. {sec.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4 Question Presets Grid */}
              <div className="pt-1">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-2">
                  Add Question Type
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {ANSWER_TYPES.map((t) => {
                    const isActive = addingToSection === sidebarTargetSection && newQuestionType === t.value;
                    return (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => handleQuickAddFromSidebar(t.value)}
                        className={`flex flex-col items-start p-3 rounded-2xl border text-left transition-all active:scale-95 group cursor-pointer ${
                          isActive
                            ? 'border-[#7030a0] bg-purple-50 ring-2 ring-[#7030a0]/30 shadow-xs'
                            : 'border-slate-200/80 hover:border-[#7030a0] bg-white hover:bg-violet-50/40'
                        }`}
                      >
                        <span className="text-xl mb-1 group-hover:scale-110 transition-transform">{t.icon}</span>
                        <span className={`text-[11px] font-bold leading-tight ${
                          isActive ? 'text-[#7030a0] font-black' : 'text-slate-800 group-hover:text-[#7030a0]'
                        }`}>
                          {t.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Sections Outline Navigator */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-lg shadow-purple-900/5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3.5">
              <div className="flex items-center gap-2">
                <ListOrdered size={16} className="text-[#7030a0]" />
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Sections Outline ({sections.length})
                </h3>
              </div>
              <span className="text-[10px] font-bold text-slate-400">Click to jump</span>
            </div>

            <div className="space-y-2">
              {sections.map((sec, idx) => {
                const isSelected = sidebarTargetSection === sec.key;
                return (
                  <div
                    key={sec.key}
                    onClick={() => handleJumpToSection(sec.key)}
                    className={`flex items-center justify-between p-2.5 rounded-2xl border transition-all cursor-pointer group ${
                      isSelected
                        ? 'border-[#7030a0] bg-purple-50/60 shadow-sm'
                        : 'border-slate-100 hover:border-slate-300 hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-5 h-5 rounded-md text-[10px] font-black flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-[#7030a0] text-white' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <span className={`text-xs font-bold block truncate ${
                          isSelected ? 'text-[#7030a0] font-black' : 'text-slate-700 group-hover:text-slate-900'
                        }`}>
                          {sec.label}
                        </span>
                        <span className="text-[10px] text-slate-400 font-semibold block">
                          {sec.questions.length} criteria • {sec.isSeeded ? 'Default' : 'Custom'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 opacity-70 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveSection(idx, 'up');
                        }}
                        disabled={idx === 0}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                        title="Move Up"
                      >
                        <ChevronUp size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveSection(idx, 'down');
                        }}
                        disabled={idx === sections.length - 1}
                        className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-20 cursor-pointer"
                        title="Move Down"
                      >
                        <ChevronDown size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>

      {/* ================= CONFIRM DELETE QUESTION MODAL ================= */}
      {deleteConfirm && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in"
          onClick={() => setDeleteConfirm(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-xl max-w-md w-full p-6 border border-slate-100 animate-scale-up text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 shrink-0">
                <Trash2 size={20} />
              </div>
              <div>
                <h3 className="font-black text-slate-800 text-lg tracking-tight">Delete Question</h3>
                <p className="text-[11px] font-semibold text-slate-400">Remove criterion from evaluation form</p>
              </div>
            </div>

            <p className="text-slate-600 text-xs font-medium leading-relaxed mb-6">
              Are you sure you want to remove &quot;<span className="font-bold text-slate-800">{deleteConfirm.label}</span>&quot; from the evaluation form?
              {deleteConfirm.isSeeded && (
                <span className="block mt-2 text-amber-700 bg-amber-50 p-2 rounded-xl text-[11px] font-semibold">
                  ⚠️ Note: This is a default evaluation criterion. Historical feedback and reports associated with this question will still be preserved.
                </span>
              )}
            </p>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-50">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={saving}
                className="px-5 py-2 rounded-xl text-white text-xs font-bold bg-rose-600 hover:bg-rose-700 active:scale-95 transition-all shadow-md shadow-rose-600/20 disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Deleting...' : 'Delete Question'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= CONFIRM DELETE SECTION MODAL ================= */}
      {deleteSectionConfirm && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in"
          onClick={() => setDeleteSectionConfirm(null)}
        >
          <div
            className="bg-white rounded-3xl shadow-xl max-w-md w-full p-6 border border-slate-100 animate-scale-up text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="font-black text-slate-800 text-lg tracking-tight">Delete Evaluation Section</h3>
                <p className="text-[11px] font-semibold text-slate-400">Remove section and all its questions</p>
              </div>
            </div>

            <p className="text-slate-600 text-xs font-medium leading-relaxed mb-6">
              Are you sure you want to remove &quot;<span className="font-bold text-slate-800">{deleteSectionConfirm.label}</span>&quot;?
              <span className="block mt-2 text-rose-700 bg-rose-50 p-2.5 rounded-xl text-[11px] font-semibold">
                ⚠️ All {deleteSectionConfirm.questions.length} questions in this section will also be deleted from the form.
              </span>
            </p>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-50">
              <button
                type="button"
                onClick={() => setDeleteSectionConfirm(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSection}
                disabled={saving}
                className="px-5 py-2 rounded-xl text-white text-xs font-bold bg-rose-600 hover:bg-rose-700 active:scale-95 transition-all shadow-md shadow-rose-600/20 disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Deleting...' : 'Delete Section'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
