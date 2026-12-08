import type {
  BlogComment,
  BlogCommentFormErrors,
  BlogCommentFormValues,
  BlogModerationCounts,
} from '../types/blog';

export function validateCommentForm(values: BlogCommentFormValues): BlogCommentFormErrors {
  const errors: BlogCommentFormErrors = {};
  const authorName = values.authorName.trim();
  const authorRole = values.authorRole.trim();
  const message = values.message.trim();
  const challengeAnswer = values.challengeAnswer.trim();

  if (values.website.trim().length > 0) {
    errors.website = 'Automated submissions are not accepted.';
  }

  if (!authorName) {
    errors.authorName = 'Please enter your name.';
  } else if (authorName.length < 2) {
    errors.authorName = 'Name should be at least 2 characters.';
  } else if (authorName.length > 60) {
    errors.authorName = 'Name must be 60 characters or fewer.';
  }

  if (authorRole.length > 60) {
    errors.authorRole = 'Role or note must be 60 characters or fewer.';
  }

  if (!message) {
    errors.message = 'Please write your feedback before submitting.';
  } else if (message.length < 8) {
    errors.message = 'Feedback should be at least 8 characters.';
  } else if (message.length > 1000) {
    errors.message = 'Feedback must be 1,000 characters or fewer.';
  }

  if (!challengeAnswer || !/^-?\d+$/.test(challengeAnswer)) {
    errors.challengeAnswer = 'Please solve the quick human check.';
  }

  return errors;
}

export function hasCommentValidationErrors(errors: BlogCommentFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function summarizeModerationCounts(comments: BlogComment[]): BlogModerationCounts {
  return comments.reduce<BlogModerationCounts>(
    (acc, item) => {
      if (item.status === 'approved') acc.approved += 1;
      else if (item.status === 'pending') acc.pending += 1;
      else if (item.status === 'hidden') acc.hidden += 1;
      return acc;
    },
    { approved: 0, pending: 0, hidden: 0 },
  );
}

export function formatCommentDate(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return 'Recently';
  }
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
