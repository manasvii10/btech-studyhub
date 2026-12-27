import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ExamEngine } from '../components/exam/ExamEngine';
import { EmptyState } from '../components/ui/EmptyState';

export function ExamAttemptPage({ mode }: { mode: 'pyq' | 'mock' }) {
  const { paperId, testId } = useParams();
  const navigate = useNavigate();
  const { db } = useApp();

  if (mode === 'pyq') {
    const paper = db.questionPapers.find((p) => p.id === paperId);
    const questions = db.questions
      .filter((q) => q.paperId === paperId)
      .sort((a, b) => a.orderIndex - b.orderIndex);

    if (!paper || questions.length === 0) {
      return (
        <EmptyState
          icon={FileQuestion}
          title="Question paper not found"
          description="This paper may have been removed or has no questions yet."
          action={<button onClick={() => navigate('/pyq')} className="btn-primary">Back to PYQ Library</button>}
        />
      );
    }

    return (
      <ExamEngine
        sourceType="pyq"
        sourceId={paper.id}
        title={paper.title}
        subjectId={paper.subjectId}
        questions={questions}
        durationMinutes={paper.durationMinutes}
        onExit={() => navigate('/pyq')}
      />
    );
  }

  const test = db.mockTests.find((t) => t.id === testId);
  const questions = test
    ? test.questionIds.map((id) => db.questions.find((q) => q.id === id)).filter(Boolean) as typeof db.questions
    : [];

  if (!test || questions.length === 0) {
    return (
      <EmptyState
        icon={FileQuestion}
        title="Mock test not found"
        description="Please choose another mock test or create a custom test."
        action={<button onClick={() => navigate('/mock-tests')} className="btn-primary">Back to Mock Tests</button>}
      />
    );
  }

  return (
    <ExamEngine
      sourceType="mock"
      sourceId={test.id}
      title={test.title}
      subjectId={test.subjectIds[0]}
      questions={questions}
      durationMinutes={test.durationMinutes}
      overrideMarksPerQuestion={test.marksPerQuestion}
      overrideNegativeMarking={test.negativeMarking}
      onExit={() => navigate('/mock-tests')}
    />
  );
}
