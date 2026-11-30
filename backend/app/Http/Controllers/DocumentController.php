<?php

namespace App\Http\Controllers;

use App\Documents\DocumentFiles;
use App\Http\Requests\DocumentRequest;
use App\Models\Document;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

class DocumentController extends Controller
{
    public function __construct(private readonly DocumentFiles $files) {}

    public function index_documents(Request $request): JsonResponse
    {
        return response()->json(Document::where('user_id', $request->user()->id)
            ->latest()->paginate(50)->withQueryString());
    }

    public function store_document(DocumentRequest $request): JsonResponse
    {
        $document = new Document($request->safe()->only('title'));
        $document->user_id = $request->user()->id;
        $this->files->save($document, $request->file('file'));

        return response()->json(['data' => $document], 201);
    }

    public function show_document(Document $document): JsonResponse
    {
        Gate::authorize('view', $document);

        return response()->json(['data' => $document]);
    }

    public function update_document(DocumentRequest $request, Document $document): JsonResponse
    {
        Gate::authorize('update', $document);
        $document->fill($request->safe()->only('title'));
        $this->files->save($document, $request->file('file'));

        return response()->json(['data' => $document]);
    }

    public function download_document(Document $document): Response
    {
        Gate::authorize('view', $document);
        return $this->files->download($document);
    }

    public function destroy_document(Document $document): Response
    {
        Gate::authorize('delete', $document);
        $this->files->delete($document);

        return response()->noContent();
    }
}
