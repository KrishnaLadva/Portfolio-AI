import {
  CodeXml,
  FileText,
  FileUser,
  ListChecks,
  Mail,
  MessageSquareQuote,
  SearchCode,
  TableProperties,
  Tag,
  Users,
  WandSparkles,
  Workflow,
} from 'lucide-react';
import type { KLToolIconKey } from '../../config/klAutomateTools';

interface KLToolIconProps {
  icon: KLToolIconKey;
  className?: string;
}

export default function KLToolIcon({ icon, className = 'h-5 w-5' }: KLToolIconProps) {
  switch (icon) {
    case 'mail':
      return <Mail className={className} aria-hidden="true" />;
    case 'file-user':
      return <FileUser className={className} aria-hidden="true" />;
    case 'message-square-quote':
      return <MessageSquareQuote className={className} aria-hidden="true" />;
    case 'file-text':
      return <FileText className={className} aria-hidden="true" />;
    case 'workflow':
      return <Workflow className={className} aria-hidden="true" />;
    case 'users':
      return <Users className={className} aria-hidden="true" />;
    case 'search-code':
      return <SearchCode className={className} aria-hidden="true" />;
    case 'code-xml':
      return <CodeXml className={className} aria-hidden="true" />;
    case 'list-checks':
      return <ListChecks className={className} aria-hidden="true" />;
    case 'wand-sparkles':
      return <WandSparkles className={className} aria-hidden="true" />;
    case 'table-properties':
      return <TableProperties className={className} aria-hidden="true" />;
    case 'tag':
      return <Tag className={className} aria-hidden="true" />;
  }
}
