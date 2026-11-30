#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameStateBase.h"
#include "VibeGameState.generated.h"
UCLASS()
class VIBESHIFT_API AVibeGameState : public AGameStateBase
{
	GENERATED_BODY()
public:
	UPROPERTY(BlueprintReadOnly, Category="Vibe") int32 Score = 0;
	UPROPERTY(BlueprintReadOnly, Category="Vibe") int32 Wave = 1;
	UPROPERTY(BlueprintReadOnly, Category="Vibe") int32 Lives = 5;
	UPROPERTY(BlueprintReadOnly, Category="Vibe") int32 YugaIndex = 0;
	UPROPERTY(BlueprintReadOnly, Category="Vibe") int32 PeakStreak = 0;
	UPROPERTY(BlueprintReadOnly, Category="Vibe") int32 MasteryStars = 1;
};
