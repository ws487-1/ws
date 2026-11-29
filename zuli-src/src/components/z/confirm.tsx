// @ts-nocheck
/* "Clear all" with an are-you-sure step (consultation 5): a neutral AlertDialog whose confirm button is the destructive
   one. The undo toast after clearing stays as the second safety net. */
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'

export function ClearAllButton({ title, body, count, onConfirm }) {
  return <AlertDialog>
    <AlertDialogTrigger asChild><Button variant="ghost" size="sm" disabled={!count}><Trash2 />Clear all</Button></AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>{title}</AlertDialogTitle><AlertDialogDescription>{body}</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction variant="destructive" onClick={onConfirm}>Clear all</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
}
